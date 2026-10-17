const TAU = Math.PI * 2;

const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

export function sampleWave(fn, { start = 0, end = 1, count = 160 } = {}) {
  const safeCount = Math.max(2, Math.round(count));
  return Array.from({ length: safeCount }, (_, index) => {
    const x = start + (index / (safeCount - 1)) * (end - start);
    return [x, fn(x)];
  });
}

export function amSignal(t, {
  messageFrequency = 1,
  carrierFrequency = 8,
  modulationIndex = 0.7,
} = {}) {
  const message = Math.cos(TAU * messageFrequency * t);
  const carrier = Math.cos(TAU * carrierFrequency * t);
  return (1 + modulationIndex * message) * carrier;
}

export function amEnvelopeState(modulationIndex) {
  const index = Number(modulationIndex);
  if (index > 1) {
    return { id: 'over', label: 'Over-modulated', tone: 'danger' };
  }
  if (Math.abs(index - 1) < 1e-9) {
    return { id: 'full', label: '100% modulation', tone: 'success' };
  }
  return { id: 'under', label: 'Clean envelope', tone: 'cyan' };
}

export function angleSignal(t, {
  mode = 'fm',
  messageFrequency = 1,
  carrierFrequency = 8,
  modulationIndex = 2,
} = {}) {
  const messagePhase = TAU * messageFrequency * t;
  const deviation = mode === 'pm'
    ? modulationIndex * Math.cos(messagePhase)
    : modulationIndex * Math.sin(messagePhase);
  return Math.cos(TAU * carrierFrequency * t + deviation);
}

export function samplingState(signalFrequency, samplingRate) {
  const nyquistRate = Math.max(0, Number(signalFrequency)) * 2;
  const rate = Math.max(0, Number(samplingRate));
  if (rate < nyquistRate) {
    return { id: 'aliasing', label: 'Aliasing', tone: 'danger' };
  }
  if (Math.abs(rate - nyquistRate) < 1e-9) {
    return { id: 'edge', label: 'Nyquist edge', tone: 'warning' };
  }
  return { id: 'safe', label: 'Faithful sampling', tone: 'success' };
}

export function quantize(value, bits) {
  const safeBits = Math.round(clamp(bits, 1, 16));
  const levels = 2 ** safeBits;
  const bounded = clamp(value, -1, 1);
  const index = Math.round(((bounded + 1) / 2) * (levels - 1));
  return (2 * index - (levels - 1)) / (levels - 1);
}

export function estimatedQuantizationSnr(bits) {
  return Number((6.02 * Math.max(1, Number(bits)) + 1.76).toFixed(2));
}

export function toSvgPath(points, width, height, range = {}) {
  if (!points.length) return '';
  const xValues = points.map(([x]) => x);
  const yValues = points.map(([, y]) => y);
  const [xMin, xMax] = range.x ?? [Math.min(...xValues), Math.max(...xValues)];
  const [yMin, yMax] = range.y ?? [Math.min(...yValues), Math.max(...yValues)];
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;
  const format = (value) => `${Number(value.toFixed(3))}`;

  return points.map(([x, y], index) => {
    const svgX = ((x - xMin) / xSpan) * width;
    const svgY = height - ((y - yMin) / ySpan) * height;
    return `${index === 0 ? 'M' : 'L'} ${format(svgX)} ${format(svgY)}`;
  }).join(' ');
}
