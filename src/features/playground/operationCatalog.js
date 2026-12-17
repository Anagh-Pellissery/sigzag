import { KERNEL_SHAPES } from './transformPipeline.js';

const KERNEL_LABELS = Object.fromEntries(KERNEL_SHAPES);

// Teaching metadata for every transformation the playground can apply.
// Kept as plain data so the UI, tests, and guided experiments share one source of truth.

export const operationCategories = [
  ['basic', 'Basic operations'],
  ['combine', 'Combine signals'],
  ['digital', 'Analog → digital'],
  ['comm', 'Communication'],
  ['system', 'Systems & noise'],
];

export const operationCatalog = {
  amplitude: {
    label: 'Amplitude', category: 'basic', icon: '↕',
    formula: 'y(t) = A · x(t)',
    description: 'Multiplies every value by the same gain A. A negative gain flips the signal upside down.',
    notice: 'The shape and the frequency peaks stay put — only their height changes.',
    params: { factor: { label: 'Gain A', min: -2, max: 3, step: 0.1, default: 1.5 } },
  },
  timeShift: {
    label: 'Time shift', category: 'basic', icon: '↔',
    formula: 'y(t) = x(t − τ)',
    description: 'Delays the signal by τ seconds. Positive τ moves it to the right (later).',
    notice: 'A delay never changes the magnitude spectrum — only the phase.',
    params: { amount: { label: 'Delay τ', unit: 's', min: -1, max: 1, step: 0.05, default: 0.25 } },
  },
  timeScale: {
    label: 'Time scale', category: 'basic', icon: '⏱',
    formula: 'y(t) = x(t / a)',
    description: 'Stretches time by a factor a. a > 1 slows the signal down; a < 1 speeds it up.',
    notice: 'Stretching in time squeezes the spectrum: frequencies divide by a.',
    params: { factor: { label: 'Stretch a', min: 0.25, max: 3, step: 0.05, default: 1.5 } },
  },
  add: {
    label: 'Add signal', category: 'combine', icon: '+',
    formula: 'y(t) = x(t) + g(t)',
    description: 'Adds a second signal g(t) point by point. Use a constant for a DC offset or a sine for a second tone.',
    notice: 'Addition is linear: the output spectrum is the two spectra added together.',
    formulaParam: true, default: { formula: '0.5 * sin(2 * pi * 7 * t)' },
  },
  multiply: {
    label: 'Multiply signal', category: 'combine', icon: '×',
    formula: 'y(t) = x(t) · g(t)',
    description: 'Multiplies by a second signal g(t). Multiplying by a cosine is the heart of every mixer.',
    notice: 'Multiplying by cos(2πf₀t) copies the spectrum to f₀ ± f — this is modulation.',
    formulaParam: true, default: { formula: 'cos(2 * pi * 8 * t)' },
  },
  sampling: {
    label: 'Sampling', category: 'digital', icon: '⋮',
    formula: 'x[n] = x(n · Tₛ)',
    description: 'Keeps one measurement every N points and discards the rest — like an ADC measuring at a fixed rate.',
    notice: 'If the sample rate drops below twice the signal frequency, the samples trace a slower, false wave: aliasing.',
    params: { every: { label: 'Keep every Nth point', min: 1, max: 64, step: 1, default: 8 } },
  },
  quantization: {
    label: 'Quantization', category: 'digital', icon: '▤',
    formula: 'y = −1 + Δ · round((x + 1) / Δ),  Δ = 2 / (L − 1)',
    description: 'Rounds each value to the nearest of L allowed levels between −1 and +1, like an ADC with limited bits.',
    notice: 'Fewer levels → a visible staircase and more quantization noise. Values beyond ±1 are clipped.',
    params: { levels: { label: 'Levels L', min: 2, max: 64, step: 1, default: 8 } },
  },
  am: {
    label: 'AM modulation', category: 'comm', icon: '◠',
    formula: 's(t) = [1 + μ · x(t)] · cos(2πf꜀t)',
    description: 'Uses the signal to vary the height (envelope) of a fast carrier wave.',
    notice: 'The spectrum shows the carrier at f꜀ with sidebands at f꜀ ± f. Above μ = 1 the envelope crosses zero: over-modulation.',
    params: {
      carrierFrequency: { label: 'Carrier f꜀', unit: 'Hz', min: 2, max: 40, step: 1, default: 12 },
      index: { label: 'Modulation index μ', min: 0, max: 2, step: 0.05, default: 0.7 },
    },
  },
  fm: {
    label: 'FM modulation', category: 'comm', icon: '∿',
    formula: 's(t) = cos(2πf꜀t + 2πΔf∫x dt)',
    description: 'Uses the signal to vary the carrier frequency. The amplitude stays constant.',
    notice: 'Bigger deviation Δf spreads energy over more frequencies (Carson: B ≈ 2(Δf + f)).',
    params: {
      carrierFrequency: { label: 'Carrier f꜀', unit: 'Hz', min: 2, max: 40, step: 1, default: 12 },
      deviation: { label: 'Deviation Δf', unit: 'Hz', min: 0, max: 15, step: 0.5, default: 4 },
    },
  },
  noise: {
    label: 'Noise', category: 'system', icon: '≋',
    formula: 'y(t) = x(t) + n(t)',
    description: 'Adds random noise, like a real channel or a cheap sensor would.',
    notice: 'Noise spreads energy across all frequencies — look at the raised floor in the spectrum.',
    params: {
      amplitude: { label: 'Noise level', min: 0, max: 1, step: 0.01, default: 0.2 },
      seed: { label: 'Random seed', min: 1, max: 99, step: 1, default: 7 },
    },
  },
  convolution: {
    label: 'Convolution (filter)', category: 'system', icon: '⊛',
    formula: 'y(t) = ∫ x(τ) · h(t − τ) dτ',
    description: 'Flips the kernel h, slides it across the signal, and adds up the overlap at every moment. This is exactly what the Convolution simulator shows, and it is how every filter works.',
    notice: 'A wider smoothing kernel spreads sharp edges out further and removes more high-frequency content. An echo kernel adds a delayed copy.',
    shapeParam: true, default: { shape: 'box', width: 0.2 },
    params: { width: { label: 'Kernel width', unit: 's', min: 0.02, max: 0.6, step: 0.01, default: 0.2 } },
  },

};

export function defaultParams(type) {
  const entry = operationCatalog[type];
  if (!entry) return {};
  if (entry.default) return JSON.parse(JSON.stringify(entry.default));
  return Object.fromEntries(Object.entries(entry.params).map(([name, spec]) => [name, spec.default]));
}

export function paramSpec(type, name) {
  return operationCatalog[type]?.params?.[name] ?? { label: name, min: 0, max: 5, step: 0.05 };
}

// Short, human description of an operation's current settings, used in the chain diagram.
export function operationSummary(operation) {
  const p = operation.params ?? {};
  switch (operation.type) {
    case 'amplitude': return `× ${p.factor}`;
    case 'timeShift': return `τ = ${p.amount} s`;
    case 'timeScale': return `a = ${p.factor}`;
    case 'add': return `+ ${p.formula ?? ''}`;
    case 'multiply': return `× ${p.formula ?? ''}`;
    case 'sampling': return `every ${p.every}`;
    case 'quantization': return `${p.levels} levels`;
    case 'am': return `f꜀ ${p.carrierFrequency} Hz · μ ${p.index}`;
    case 'fm': return `f꜀ ${p.carrierFrequency} Hz · Δf ${p.deviation}`;
    case 'noise': return `level ${p.amplitude}`;
    case 'convolution': return p.shape ? `${KERNEL_LABELS[p.shape] ?? p.shape} · ${p.width} s` : `${p.kernel?.length ?? 0}-tap kernel`;
    default: return '';
  }
}

const op = (type, params = {}) => ({ type, enabled: true, params: { ...defaultParams(type), ...params } });

// Guided experiments: each loads a ready-made setup and asks the student to notice one thing.
export const experiments = [
  {
    id: 'aliasing', title: 'Catch aliasing in the act', level: 'Sampling',
    goal: 'A 6 Hz sine sampled too slowly pretends to be a slower wave.',
    steps: ['Watch the red samples trace a slow false wave.', 'Lower “Keep every Nth point” until the samples follow the real 6 Hz wave again.', 'Check the Nyquist readout: fₛ must exceed 12 Hz.'],
    preset: { type: 'sine', amplitude: 1, frequency: 6, phase: 0 }, operations: [op('sampling', { every: 26 })],
  },
  {
    id: 'overmod', title: 'Over-modulate an AM radio', level: 'Communication',
    goal: 'See why the modulation index must stay at or below 1.',
    steps: ['The envelope follows the message while μ < 1.', 'Push μ past 1 and watch the envelope fold through zero.', 'Compare the spectrum: carrier at f꜀, sidebands at f꜀ ± 1 Hz.'],
    preset: { type: 'sine', amplitude: 1, frequency: 1, phase: 0 }, operations: [op('am', { carrierFrequency: 12, index: 0.6 })],
  },
  {
    id: 'denoise', title: 'Filter out the noise', level: 'Systems',
    goal: 'A moving-average filter trades sharpness for smoothness.',
    steps: ['Bypass the filter to see the raw noisy signal.', 'Enable it again and compare the spectra: high frequencies drop.', 'Widen the kernel, or switch it to Gaussian, and watch the trade-off.'],
    preset: { type: 'sine', amplitude: 1, frequency: 2, phase: 0 },
    operations: [op('noise', { amplitude: 0.35 }), op('convolution', { shape: 'box', width: 0.06 })],
  },
  {
    id: 'staircase', title: 'Hear the staircase (quantization)', level: 'Sampling',
    goal: 'Every bit you remove doubles the step size.',
    steps: ['Start at 4 levels (2 bits) and look at the staircase.', 'Raise the levels to 16 and 64.', 'Notice the output peak and RMS getting closer to the input.'],
    preset: { type: 'sine', amplitude: 1, frequency: 1, phase: 0 }, operations: [op('quantization', { levels: 4 })],
  },
  {
    id: 'order', title: 'Does order matter?', level: 'Basics',
    goal: 'Shift-then-stretch is not the same as stretch-then-shift.',
    steps: ['Note where the pulse ends up.', 'Use ↑ / ↓ to swap the two steps.', 'The pulse moves: time operations do not commute.'],
    preset: { type: 'pulse', amplitude: 1, frequency: 1, center: 0, width: 0.3 },
    operations: [op('timeShift', { amount: 0.3 }), op('timeScale', { factor: 2 })],
  },
  {
    id: 'mixer', title: 'Build a mixer', level: 'Communication',
    goal: 'Multiplying two sines creates sum and difference frequencies.',
    steps: ['The input is a 2 Hz sine; it is multiplied by an 8 Hz cosine.', 'Find the two peaks in the spectrum: 8 − 2 and 8 + 2 Hz.', 'Change 8 to another value and predict the new peaks first.'],
    preset: { type: 'sine', amplitude: 1, frequency: 2, phase: 0 }, operations: [op('multiply', { formula: 'cos(2 * pi * 8 * t)' })],
  },
];
