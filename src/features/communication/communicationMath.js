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

export function amDetectedEnvelope(t, {
  messageFrequency = 1,
  modulationIndex = 0.7,
} = {}) {
  return Math.abs(1 + modulationIndex * Math.cos(TAU * messageFrequency * t));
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
    return { id: 'edge', label: 'Nyquist edge', tone: 'warning', phaseSensitive: true };
  }
  return { id: 'safe', label: 'Faithful sampling', tone: 'success' };
}

export function qamSignal(t, {
  messageFrequency = 1,
  carrierFrequency = 8,
} = {}) {
  const messagePhase = TAU * messageFrequency * t;
  const carrierPhase = TAU * carrierFrequency * t;
  const inPhase = Math.cos(messagePhase) * Math.cos(carrierPhase);
  const quadrature = Math.sin(messagePhase) * Math.sin(carrierPhase);
  return inPhase + quadrature;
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

export function carsonBandwidth(peakDeviation, messageBandwidth) {
  return 2 * (Math.max(0, Number(peakDeviation)) + Math.max(0, Number(messageBandwidth)));
}

export function aliasedFrequency(signalFrequency, samplingRate) {
  const frequency = Math.abs(Number(signalFrequency)) || 0;
  const rate = Math.abs(Number(samplingRate)) || 1;
  return Math.abs((((frequency + rate / 2) % rate) + rate) % rate - rate / 2);
}

export function sidebandProfile(mode, carrierFrequency, messageFrequency) {
  const carrier = Math.max(0, Number(carrierFrequency));
  const message = Math.max(0, Number(messageFrequency));
  const profiles = {
    am: {
      frequencies: [carrier - message, carrier, carrier + message],
      amplitudes: [0.5, 1, 0.5],
      bandwidth: message * 2,
      carrierVisible: true,
    },
    dsb: {
      frequencies: [carrier - message, carrier + message],
      amplitudes: [1, 1],
      bandwidth: message * 2,
      carrierVisible: false,
    },
    ssb: {
      frequencies: [carrier + message],
      amplitudes: [1],
      bandwidth: message,
      carrierVisible: false,
    },
    vsb: {
      frequencies: [carrier - message * 0.25, carrier + message],
      amplitudes: [0.35, 1],
      bandwidth: message * 1.25,
      carrierVisible: false,
    },
    qam: {
      frequencies: [carrier - message, carrier + message],
      amplitudes: [0.75, 0.75],
      bandwidth: message * 2,
      carrierVisible: false,
    },
  };
  return profiles[mode] ?? profiles.am;
}

export function toSvgPath(points, width, height, range = {}) {
  if (!points.length) return '';
  const xValues = points.map(([x]) => x);
  const yValues = points.map(([, y]) => y).filter((value) => typeof value === 'number' && Number.isFinite(value));
  const [xMin, xMax] = range.x ?? [Math.min(...xValues), Math.max(...xValues)];
  const [yMin, yMax] = range.y ?? (yValues.length ? [Math.min(...yValues), Math.max(...yValues)] : [-1, 1]);
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;
  const format = (value) => `${Number(value.toFixed(3))}`;
  let segmentOpen = false;

  return points.flatMap(([x, y]) => {
    if (typeof y !== 'number' || !Number.isFinite(y)) {
      segmentOpen = false;
      return [];
    }
    const svgX = ((x - xMin) / xSpan) * width;
    const svgY = height - ((y - yMin) / ySpan) * height;
    const command = `${segmentOpen ? 'L' : 'M'} ${format(svgX)} ${format(svgY)}`;
    segmentOpen = true;
    return command;
  }).join(' ');
}
