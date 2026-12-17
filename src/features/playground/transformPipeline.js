import { evaluateSignalAst } from './evaluate.js';
import { parseSignalExpression } from './parser.js';

const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const activeValue = (params, x) => {
  if (params.ast) return evaluateSignalAst(params.ast, x);
  return finite(params.value, 0);
};

function preparedParams(params, warnings, operation) {
  if (!params.formula || params.ast) return params;
  try {
    return { ...params, ast: parseSignalExpression(params.formula) };
  } catch {
    warnings.push(`Operation “${operation.id ?? operation.type}” has an invalid formula and was skipped.`);
    return null;
  }
}

function seededNoise(seed, index) {
  let value = (Math.trunc(seed) ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return ((value >>> 0) / 0xffffffff) * 2 - 1;
}

export const KERNEL_SHAPES = [
  ['box', 'Moving average'],
  ['triangle', 'Triangle'],
  ['gaussian', 'Gaussian'],
  ['echo', 'Echo'],
  ['edge', 'Edge detector'],
];

// A kernel h(t) of a given width in seconds, sampled every dt seconds, as [sampleOffset, weight] taps.
// Smoothing kernels are centred (no delay) and normalised to unit area, so they keep the signal's level.
export function buildTimeKernel(shape, width, dt) {
  const span = Math.max(dt, Math.abs(width));
  const normalise = (taps) => {
    const total = taps.reduce((sum, [, weight]) => sum + weight, 0) || 1;
    return taps.map(([offset, weight]) => [offset, weight / total]);
  };
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
  switch (shape) {
    case 'triangle': {
      const half = Math.max(1, Math.round(span / 2 / dt));
      return normalise(range(-half, half).map((k) => [k, 1 - Math.abs(k) / (half + 1)]));
    }
    case 'gaussian': {
      const sigma = Math.max(1, span / 4 / dt);
      const reach = Math.ceil(3 * sigma);
      return normalise(range(-reach, reach).map((k) => [k, Math.exp(-0.5 * (k / sigma) ** 2)]));
    }
    case 'echo': return [[0, 1], [Math.max(1, Math.round(span / dt)), 0.6]];
    case 'edge': {
      const half = Math.max(1, Math.round(span / 2 / dt));
      return [[-half, 0.5], [half, -0.5]];
    }
    case 'box':
    default: {
      const count = Math.max(1, Math.round(span / dt));
      const start = -Math.floor((count - 1) / 2);
      return normalise(range(start, start + count - 1).map((k) => [k, 1]));
    }
  }
}

export function applyTransformPipeline(sourcePoints, operations = [], context = {}) {
  let points = sourcePoints.map(([x, y]) => [x, y]);
  const warnings = [];

  for (const operation of operations) {
    if (!operation?.enabled) continue;
    const params = preparedParams(operation.params ?? {}, warnings, operation);
    if (!params) continue;
    switch (operation.type) {
      case 'amplitude': {
        const factor = finite(params.factor, 1);
        points = points.map(([x, y]) => [x, y === null ? null : y * factor]);
        break;
      }
      case 'timeShift': {
        const amount = finite(params.amount, 0);
        points = points.map(([x, y]) => [x + amount, y]);
        break;
      }
      case 'timeScale': {
        const factor = finite(params.factor, 1);
        if (factor === 0) {
          warnings.push(`Operation “${operation.id ?? operation.type}” used a zero time scale and was skipped.`);
          break;
        }
        points = points.map(([x, y]) => [x * factor, y]);
        break;
      }
      case 'add': points = points.map(([x, y]) => [x, y === null ? null : y + activeValue(params, x)]); break;
      case 'multiply': points = points.map(([x, y]) => [x, y === null ? null : y * activeValue(params, x)]); break;
      case 'noise': {
        const amplitude = Math.abs(finite(params.amplitude, 0.1));
        const seed = finite(params.seed, context.seed ?? 1);
        points = points.map(([x, y], index) => [x, y === null ? null : y + amplitude * seededNoise(seed, index)]);
        break;
      }
      case 'sampling': {
        const every = Math.max(1, Math.round(finite(params.every, 2)));
        points = points.map(([x, y], index) => [x, index % every === 0 ? y : null]);
        break;
      }
      case 'quantization': {
        const levels = Math.max(2, Math.round(finite(params.levels, 8)));
        points = points.map(([x, y]) => {
          if (y === null) return [x, null];
          const bounded = Math.max(-1, Math.min(1, y));
          const levelIndex = Math.round(((bounded + 1) / 2) * (levels - 1));
          return [x, (2 * levelIndex - (levels - 1)) / (levels - 1)];
        });
        break;
      }
      case 'am': {
        const carrierFrequency = Math.max(0, finite(params.carrierFrequency, 8));
        const index = finite(params.index, 1);
        points = points.map(([x, y]) => [x, y === null ? null : (1 + index * y) * Math.cos(2 * Math.PI * carrierFrequency * x)]);
        break;
      }
      case 'fm': {
        const carrierFrequency = Math.max(0, finite(params.carrierFrequency, 8));
        const deviation = finite(params.deviation, 2);
        let phase = 2 * Math.PI * carrierFrequency * (points[0]?.[0] ?? 0);
        points = points.map(([x, y], pointIndex, source) => {
          if (pointIndex > 0) {
            const [previousX, previousY] = source[pointIndex - 1];
            const message = y === null || previousY === null ? 0 : (previousY + y) / 2;
            phase += 2 * Math.PI * (carrierFrequency + deviation * message) * (x - previousX);
          }
          return [x, y === null ? null : Math.cos(phase)];
        });
        break;
      }
      case 'convolution': {
        // Taps are [sampleOffset, weight] pairs: y[n] = Σ weight · x[n − offset] (samples outside the window count as 0).
        let taps;
        if (params.shape) {
          const dt = points.length > 1 ? Math.abs(points[1][0] - points[0][0]) : 0;
          taps = dt > 0 ? buildTimeKernel(params.shape, finite(params.width, 0.2), dt) : [[0, 1]];
        } else {
          const kernel = Array.isArray(params.kernel) && params.kernel.length ? params.kernel.map((entry) => finite(entry, 0)) : [1];
          taps = kernel.map((weight, offset) => [offset, weight]);
        }
        const source = points;
        points = source.map(([x], index) => [x, taps.reduce((total, [offset, weight]) => {
          const sample = source[index - offset]?.[1];
          return total + (sample === null || sample === undefined ? 0 : sample) * weight;
        }, 0)]);
        break;
      }
      default: warnings.push(`Unknown operation “${operation.type}” was skipped.`); break;
    }
  }

  return { points, warnings };
}
