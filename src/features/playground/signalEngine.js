import { evaluateSignalAst } from './evaluate.js';
import { applyTransformPipeline } from './transformPipeline.js';
import { estimateSpectrum } from './spectrum.js';

const MAX_POINTS = 4096;
const MAX_PLOT_VALUE = 1_000_000;
const safePoint = (x, value) => [Math.abs(x) < 1e-12 ? 0 : x, Number.isFinite(value) && Math.abs(value) <= MAX_PLOT_VALUE ? value : null];

function metricsFor(points) {
  const values = points.map(([, value]) => value).filter(Number.isFinite);
  if (!values.length) return { peak: 0, rms: 0, validSamples: 0 };
  return {
    peak: Math.max(...values.map(Math.abs)),
    rms: Math.sqrt(values.reduce((total, value) => total + value ** 2, 0) / values.length),
    validSamples: values.length,
  };
}

export function runSignalEngine({ ast, domain = [-1, 1], resolution = 512, operations = [] }) {
  const warnings = [];
  const requested = Math.round(Number(resolution) || 512);
  const count = Math.max(2, Math.min(MAX_POINTS, requested));
  if (requested > MAX_POINTS) warnings.push(`Resolution was limited to ${MAX_POINTS} points to keep the workspace responsive.`);
  const start = Number.isFinite(domain[0]) ? domain[0] : -1;
  const end = Number.isFinite(domain[1]) && domain[1] > start ? domain[1] : start + 2;
  let undefinedCount = 0;
  const inputPoints = Array.from({ length: count }, (_, index) => {
    const x = start + ((end - start) * index) / (count - 1);
    const point = safePoint(x, evaluateSignalAst(ast, x));
    if (point[1] === null) undefinedCount += 1;
    return point;
  });
  if (undefinedCount) warnings.push(`${undefinedCount} undefined or extreme sample${undefinedCount === 1 ? '' : 's'} became plot gaps.`);

  const transformed = applyTransformPipeline(inputPoints, operations);
  const outputPoints = transformed.points.map(([x, value]) => safePoint(x, value));
  warnings.push(...transformed.warnings);
  const sampleRate = (count - 1) / (end - start);
  const inputMetrics = metricsFor(inputPoints);
  const outputMetrics = metricsFor(outputPoints);
  const activeCount = operations.filter((operation) => operation.enabled).length;

  return {
    inputPoints,
    outputPoints,
    spectrum: estimateSpectrum(outputPoints, sampleRate),
    metrics: { input: inputMetrics, output: outputMetrics },
    warnings,
    observation: activeCount
      ? `${activeCount} active operation${activeCount === 1 ? '' : 's'} changed the signal peak from ${inputMetrics.peak.toFixed(2)} to ${outputMetrics.peak.toFixed(2)}.`
      : 'The output currently matches the input signal.',
  };
}
