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

function dominantFrequency(spectrum) {
  let best = null;
  for (const bin of spectrum) {
    if (bin.frequency <= 0) continue;
    if (!best || bin.magnitude > best.magnitude) best = bin;
  }
  return best && best.magnitude > 0.02 ? best.frequency : null;
}

const toSafePoints = (points) => points.map(([x, value]) => safePoint(x, value));

export function runSignalEngine({ ast, domain = [-1, 1], resolution = 512, operations = [], focusIndex = null }) {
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
  let betweenSampleDiscontinuities = 0;
  for (let index = 1; index < inputPoints.length; index += 1) {
    const left = inputPoints[index - 1];
    const right = inputPoints[index];
    if (left[1] === null || right[1] === null) continue;
    const midpoint = (left[0] + right[0]) / 2;
    if (safePoint(midpoint, evaluateSignalAst(ast, midpoint))[1] === null) {
      right[1] = null;
      undefinedCount += 1;
      betweenSampleDiscontinuities += 1;
    }
  }
  if (undefinedCount) warnings.push(`${undefinedCount} undefined or extreme sample${undefinedCount === 1 ? '' : 's'} became plot gaps.`);
  if (betweenSampleDiscontinuities) warnings.push(`${betweenSampleDiscontinuities} discontinuity${betweenSampleDiscontinuities === 1 ? '' : 'ies'} detected between samples.`);

  const transformed = applyTransformPipeline(inputPoints, operations);
  let transformedInvalidCount = 0;
  const outputPoints = transformed.points.map(([x, value]) => {
    const point = safePoint(x, value);
    if (value !== null && point[1] === null) transformedInvalidCount += 1;
    return point;
  });
  warnings.push(...transformed.warnings);
  if (transformedInvalidCount) warnings.push(`${transformedInvalidCount} transformed sample${transformedInvalidCount === 1 ? '' : 's'} became plot gaps.`);
  const outputSpan = Math.abs((outputPoints.at(-1)?.[0] ?? 0) - (outputPoints[0]?.[0] ?? 0));
  const sampleRate = outputSpan > 1e-12 ? (count - 1) / outputSpan : 0;
  const inputMetrics = metricsFor(inputPoints);
  const outputMetrics = metricsFor(outputPoints);
  const activeCount = operations.filter((operation) => operation.enabled).length;
  const inputSpan = Math.abs(end - start);
  const inputRate = inputSpan > 1e-12 ? (count - 1) / inputSpan : 0;
  const spectrum = sampleRate ? estimateSpectrum(outputPoints, sampleRate) : [];
  const inputSpectrum = inputRate ? estimateSpectrum(inputPoints, inputRate) : [];

  let focus = null;
  if (Number.isInteger(focusIndex) && focusIndex >= 0 && focusIndex < operations.length) {
    const before = toSafePoints(applyTransformPipeline(inputPoints, operations.slice(0, focusIndex)).points);
    const after = toSafePoints(applyTransformPipeline(inputPoints, operations.slice(0, focusIndex + 1)).points);
    const spanOf = (points) => Math.abs((points.at(-1)?.[0] ?? 0) - (points[0]?.[0] ?? 0));
    const rateOf = (points) => (spanOf(points) > 1e-12 ? (count - 1) / spanOf(points) : 0);
    focus = {
      index: focusIndex,
      before,
      after,
      beforeSpectrum: rateOf(before) ? estimateSpectrum(before, rateOf(before)) : [],
      afterSpectrum: rateOf(after) ? estimateSpectrum(after, rateOf(after)) : [],
      beforeMetrics: metricsFor(before),
      afterMetrics: metricsFor(after),
    };
  }

  return {
    inputPoints,
    outputPoints,
    spectrum,
    inputSpectrum,
    sampleRate: inputRate,
    dominant: { input: dominantFrequency(inputSpectrum), output: dominantFrequency(spectrum) },
    focus,
    outputStyle: operations.some((operation) => operation.enabled && operation.type === 'sampling') ? 'samples' : 'line',
    metrics: { input: inputMetrics, output: outputMetrics },
    warnings,
    observation: activeCount
      ? `${activeCount} active operation${activeCount === 1 ? '' : 's'} changed the signal peak from ${inputMetrics.peak.toFixed(2)} to ${outputMetrics.peak.toFixed(2)}.`
      : 'The output currently matches the input signal.',
  };
}
