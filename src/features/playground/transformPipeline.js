import { evaluateSignalAst } from './evaluate.js';
import { parseSignalExpression } from './parser.js';

const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const activeValue = (params, x) => {
  if (params.ast) return evaluateSignalAst(params.ast, x);
  if (params.formula) return evaluateSignalAst(parseSignalExpression(params.formula), x);
  return finite(params.value, 0);
};

function seededNoise(seed, index) {
  let value = (Math.trunc(seed) ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return ((value >>> 0) / 0xffffffff) * 2 - 1;
}

export function applyTransformPipeline(sourcePoints, operations = [], context = {}) {
  let points = sourcePoints.map(([x, y]) => [x, y]);
  const warnings = [];

  for (const operation of operations) {
    if (!operation?.enabled) continue;
    const params = operation.params ?? {};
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
        points = points.map(([x, y]) => [x, y === null ? null : Math.cos(2 * Math.PI * carrierFrequency * x + deviation * y)]);
        break;
      }
      case 'convolution': {
        const kernel = Array.isArray(params.kernel) && params.kernel.length ? params.kernel.map((entry) => finite(entry, 0)) : [1];
        points = points.map(([x], index) => [x, kernel.reduce((total, coefficient, offset) => {
          const sample = points[index - offset]?.[1];
          return total + (sample === null || sample === undefined ? 0 : sample) * coefficient;
        }, 0)]);
        break;
      }
      default: warnings.push(`Unknown operation “${operation.type}” was skipped.`); break;
    }
  }

  return { points, warnings };
}
