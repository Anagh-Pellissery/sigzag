import { antennaTopics } from '../antenna/antennaTopics.js';

const scene = (id, caption, visual, options = {}) => ({ id, duration: options.duration ?? 3200, caption, visual, checkpoint: options.checkpoint });
const lesson = (title, scenes) => ({ title, scenes });
const sineStarter = (frequency = 1, operations = []) => ({ preset: { type: 'sine', amplitude: 1, frequency, phase: 0 }, operations, domain: [-1, 1], resolution: 512 });

export const topics = [
  {
    id: 'convolution', route: '/convolution', subject: 'signals', title: 'Convolution', shortTitle: 'Convolution', simulationKey: 'convolution',
    summary: 'Slide one signal across another and measure the overlap that creates the output.', formula: 'y(t) = ∫ x(τ)h(t − τ)dτ',
    lesson: lesson('How overlap becomes an output', [
      scene('flip', 'First, flip the kernel: h(τ) becomes h(−τ), so its tall edge now faces right.', { kind: 'convolve', t0: -1.3, t1: -1.3, ghost: true, label: 'flip h(τ)' }),
      scene('shift', 'Now slide the flipped kernel to the right. Its position is the output time t.', { kind: 'convolve', t0: -1.3, t1: -0.15, label: 'shift by t' }),
      scene('multiply', 'Where the kernel overlaps the input, multiply their heights. That is the shaded region.', { kind: 'convolve', t0: -0.15, t1: 0.35, label: 'multiply' }, { checkpoint: { prompt: 'Move the overlap until it is largest.' } }),
      scene('integrate', 'The shaded area is one output value y(t). Keep sliding and y(t) is traced out below.', { kind: 'convolve', t0: 0.35, t1: 1.1, label: 'integrate' }),
      scene('output', 'Sweep every shift and the full convolution y = x * h appears.', { kind: 'convolve', t0: -1.6, t1: 1.6, label: 'output y(t)' }, { duration: 4200 }),
    ]),
    playgroundStarter: { preset: { type: 'pulse', amplitude: 1, width: 0.8, center: 0 }, operations: [{ id: 'smooth', type: 'convolution', enabled: true, params: { shape: 'box', width: 0.4 } }], domain: [-1, 1], resolution: 512 },
    prompts: ['Change the kernel width and watch the edges spread.', 'Switch the kernel to Echo, then to Edge detector.', 'Find the shift with maximum overlap in the simulator.'], relatedConcepts: ['Impulse response', 'LTI systems', 'Filtering'],
  },
  {
    id: 'fourier', route: '/fourier', subject: 'signals', title: 'Fourier Transform', shortTitle: 'Fourier', simulationKey: 'fourier',
    summary: 'Reveal which frequencies are hidden inside a time signal.', formula: 'X(f) = ∫ x(t)e^(−j2πft)dt',
    lesson: lesson('From waveform to spectrum', [
      scene('signal', 'Begin with a signal changing through time.', { kind: 'wave', frequency: 2, label: 'x(t)' }),
      scene('wind', 'Wind the signal around a circle at a chosen test frequency.', { kind: 'orbit', phase: .2, label: 'winding' }),
      scene('match', 'At a matching frequency, the wrapped signal leans in one direction.', { kind: 'orbit', phase: .62, label: 'frequency match' }, { checkpoint: { prompt: 'Tune the test frequency to the strongest match.' } }),
      scene('peak', 'That directional average becomes a peak in the spectrum.', { kind: 'spectrum', peaks: [2], label: 'spectrum peak' }),
    ]),
    playgroundStarter: sineStarter(3), prompts: ['Add a second tone.', 'Compare narrow and broad pulses.'], relatedConcepts: ['Spectrum', 'Phase', 'Bandwidth'],
  },
  {
    id: 'fourier-series', route: '/fourier-series', subject: 'signals', title: 'Fourier Series', shortTitle: 'Series', simulationKey: 'fourier-series',
    summary: 'Build periodic shapes by stacking simple harmonic sinusoids.', formula: 'x(t) = a₀ + Σ[aₙcos(nω₀t) + bₙsin(nω₀t)]',
    lesson: lesson('Build a waveform one harmonic at a time', [
      scene('fundamental', 'The fundamental sets the repetition rate.', { kind: 'wave', frequency: 1, label: 'fundamental' }),
      scene('third', 'Add the third harmonic to sharpen the edges.', { kind: 'wave', frequency: 3, secondary: true, label: '+ 3rd harmonic' }),
      scene('stack', 'More odd harmonics make the reconstruction closer.', { kind: 'fourierSum', harmonics: 5, label: '5 odd harmonics' }, { checkpoint: { prompt: 'Add enough harmonics to recognize a square wave.' } }),
      scene('gibbs', 'Near a jump, a small overshoot remains: the Gibbs phenomenon.', { kind: 'fourierSum', harmonics: 9, label: 'finite-series edge overshoot' }),
    ]),
    playgroundStarter: { preset: { type: 'square', amplitude: 1, frequency: 1 }, operations: [], domain: [-1, 1], resolution: 512 }, prompts: ['Compare three and nine harmonics.'], relatedConcepts: ['Harmonics', 'Periodic signals', 'Gibbs phenomenon'],
  },
  {
    id: 'laplace', route: '/laplace', subject: 'signals', title: 'Laplace Transform', shortTitle: 'Laplace', simulationKey: 'laplace',
    summary: 'Use exponential weighting to expose growth, decay, oscillation, and stability.', formula: 'X(s) = ∫₀∞ x(t)e^(−st)dt',
    lesson: lesson('See the complex s-plane', [
      scene('weight', 'Exponential weighting asks how a signal behaves as time grows.', { kind: 'decay', phase: .1, label: 'e⁻ˢᵗ weighting' }),
      scene('plane', 'Each complex value s combines a decay rate and an oscillation.', { kind: 'plane', points: [], label: 's-plane' }),
      scene('poles', 'Poles mark natural modes where the response becomes large.', { kind: 'plane', points: [[-.45, .4], [-.45, -.4]], label: 'poles' }, { checkpoint: { prompt: 'Move a pole into the left half-plane.' } }),
      scene('stable', 'Poles in the left half-plane decay, giving a stable response.', { kind: 'decay', phase: .8, label: 'stable decay' }),
    ]),
    playgroundStarter: { preset: { type: 'exponential', amplitude: 1, rate: -1 }, operations: [], domain: [0, 4], resolution: 512 }, prompts: ['Compare growth and decay.'], relatedConcepts: ['Poles', 'ROC', 'Stability'],
  },
  {
    id: 'ztransform', route: '/ztransform', subject: 'signals', title: 'Z-Transform', shortTitle: 'Z-Transform', simulationKey: 'ztransform',
    summary: 'Map discrete sequences into the z-plane and read system behavior from poles.', formula: 'X(z) = Σ x[n]z⁻ⁿ',
    lesson: lesson('From samples to the z-plane', [
      scene('sequence', 'A discrete signal exists only at indexed sample positions.', { kind: 'samples', count: 8, label: 'x[n]' }),
      scene('map', 'The z-transform maps that sequence onto a complex plane.', { kind: 'plane', points: [[.4, .3]], label: 'z-plane' }),
      scene('circle', 'The unit circle reveals the frequency response.', { kind: 'orbit', phase: .5, label: 'unit circle' }, { checkpoint: { prompt: 'Compare a pole inside and outside the unit circle.' } }),
      scene('stability', 'For a causal system, poles inside the unit circle indicate stability.', { kind: 'plane', points: [[.5, .25], [.5, -.25]], label: 'stable poles' }),
    ]),
    playgroundStarter: sineStarter(2, [{ id: 'sample', type: 'sampling', enabled: true, params: { every: 5 } }]), prompts: ['Move the pole radius.'], relatedConcepts: ['Unit circle', 'Discrete time', 'ROC'],
  },
  {
    id: 'system', route: '/communication/lab?chapter=system', subject: 'communication', title: 'Communication System', shortTitle: 'System', simulationKey: 'communication-system',
    summary: 'Follow information from its source through a noisy channel and back to meaning.', formula: 'message → transmitter → channel → receiver',
    lesson: lesson('Follow one message end to end', [
      scene('source', 'The source creates information: voice, image, or data.', { kind: 'blocks', active: 0, label: 'source' }),
      scene('modulate', 'The transmitter prepares and modulates the message.', { kind: 'blocks', active: 1, label: 'transmitter' }),
      scene('channel', 'The channel carries the signal and adds unwanted noise.', { kind: 'blocks', active: 2, label: 'channel + noise' }, { checkpoint: { prompt: 'Lower the noise until the message is recognizable.' } }),
      scene('detect', 'The receiver detects and decodes what arrived.', { kind: 'blocks', active: 3, label: 'receiver' }),
      scene('recover', 'A successful system recovers the original meaning.', { kind: 'blocks', active: 4, label: 'destination' }),
    ]),
    playgroundStarter: sineStarter(2, [{ id: 'noise', type: 'noise', enabled: true, params: { amplitude: .18, seed: 7 } }]), prompts: ['Raise channel noise.', 'Bypass noise and compare.'], relatedConcepts: ['SNR', 'Channel', 'Detection'],
  },
  {
    id: 'am', route: '/communication/lab?chapter=am', subject: 'communication', title: 'Amplitude Modulation', shortTitle: 'AM', simulationKey: 'am',
    summary: 'Place a message in the changing envelope of a faster carrier.', formula: 's(t) = [1 + μm(t)]cos(2πfct)',
    lesson: lesson('Put information into an envelope', [
      scene('message', 'Start with a slow message and a fast carrier.', { kind: 'dual-wave', frequency: 1, carrier: 8, label: 'message + carrier' }),
      scene('multiply', 'Scale the carrier amplitude with the message.', { kind: 'am', carrier: 8, message: 1, index: .7, label: 'AM waveform' }),
      scene('envelope', 'The smooth outline copies the message for simple detection.', { kind: 'am', carrier: 8, message: 1, index: .95, highlight: 'envelope', label: 'read the envelope' }, { checkpoint: { prompt: 'Set the modulation index near 1 without crossing it.' } }),
      scene('spectrum', 'AM creates a carrier and two sidebands.', { kind: 'spectrum', peaks: [7, 8, 9], label: 'fc ± fm' }),
      scene('over', 'Above 100% modulation, the envelope crosses zero and distorts.', { kind: 'am', carrier: 8, message: 1, index: 1.3, label: 'over-modulation' }),
    ]),
    playgroundStarter: sineStarter(1, [{ id: 'am', type: 'am', enabled: true, params: { carrierFrequency: 8, index: .7 } }]), prompts: ['Cross μ = 1.', 'Change carrier frequency.'], relatedConcepts: ['Envelope', 'Sidebands', 'Detector'],
  },
  {
    id: 'sidebands', route: '/communication/lab?chapter=sidebands', subject: 'communication', title: 'Sidebands & Multiplexing', shortTitle: 'Sidebands', simulationKey: 'sidebands',
    summary: 'Compare how modulation methods spend bandwidth and combine independent channels.', formula: 'fUSB = fc + fm · fLSB = fc − fm',
    lesson: lesson('Read information in frequency', [
      scene('carrier', 'A carrier begins as one sharp frequency.', { kind: 'spectrum', peaks: [8], label: 'carrier' }),
      scene('bands', 'Modulation adds upper and lower sidebands.', { kind: 'spectrum', peaks: [7, 8, 9], label: 'AM' }),
      scene('suppress', 'Suppressing the carrier saves power; one sideband can save bandwidth.', { kind: 'spectrum', peaks: [9], label: 'SSB' }, { checkpoint: { prompt: 'Choose the narrowest mode that keeps the message.' } }),
      scene('qam', 'QAM carries two messages on perpendicular carriers.', { kind: 'constellation', count: 4, label: 'I + Q' }),
    ]),
    playgroundStarter: sineStarter(1, [{ id: 'multiply', type: 'multiply', enabled: true, params: { formula: 'cos(2 * pi * 8 * t)' } }]), prompts: ['Compare DSB and SSB bandwidth.'], relatedConcepts: ['DSB-SC', 'SSB', 'QAM', 'FDM'],
  },
  {
    id: 'angle', route: '/communication/lab?chapter=angle', subject: 'communication', title: 'Angle Modulation', shortTitle: 'FM / PM', simulationKey: 'angle',
    summary: 'Encode information by bending instantaneous frequency or phase.', formula: 's(t) = Acos[2πfct + φ(t)]',
    lesson: lesson('Bend angle, not amplitude', [
      scene('angle', 'FM and PM keep amplitude steady while changing angle.', { kind: 'wave', frequency: 8, label: 'constant amplitude' }),
      scene('deviation', 'A stronger message produces greater frequency deviation.', { kind: 'wave', frequency: 10, variable: true, label: 'frequency deviation' }),
      scene('bandwidth', 'Wider deviation uses more bandwidth but improves noise performance.', { kind: 'spectrum', peaks: [5, 7, 8, 9, 11], label: 'wideband FM' }, { checkpoint: { prompt: 'Balance deviation against occupied bandwidth.' } }),
      scene('pll', 'A phase-locked loop follows the changing angle to recover the message.', { kind: 'orbit', phase: .72, label: 'PLL tracking' }),
    ]),
    playgroundStarter: sineStarter(1, [{ id: 'fm', type: 'fm', enabled: true, params: { carrierFrequency: 8, deviation: 2 } }]), prompts: ['Increase deviation.', 'Compare FM and AM.'], relatedConcepts: ['NBFM', 'Carson rule', 'PLL'],
  },
  {
    id: 'sampling', route: '/communication/lab?chapter=sampling', subject: 'communication', title: 'Sampling, Quantization & Noise', shortTitle: 'Sampling', simulationKey: 'sampling',
    summary: 'Turn an analog waveform into numbers and see exactly where information is lost.', formula: 'fs > 2fmax',
    lesson: lesson('Cross from analog to digital', [
      scene('samples', 'Sampling measures the analog wave at discrete moments.', { kind: 'samples', count: 14, label: 'samples' }),
      scene('nyquist', 'Above twice the signal frequency, samples retain enough information.', { kind: 'samples', count: 9, label: 'Nyquist boundary' }, { checkpoint: { prompt: 'Raise the sample rate until aliasing disappears.' } }),
      scene('quantize', 'Quantization rounds each sample to one allowed level.', { kind: 'steps', count: 8, label: 'quantized levels' }),
      scene('encode', 'PCM encodes those levels as bits for regeneration and transport.', { kind: 'bits', value: '011 101 110 010', label: 'PCM words' }),
      scene('recover', 'Filtering reconstructs the waveform; more levels reduce quantization noise.', { kind: 'dual-wave', frequency: 2, carrier: 2, label: 'reconstruction' }),
    ]),
    playgroundStarter: sineStarter(3, [{ id: 'sample', type: 'sampling', enabled: true, params: { every: 5 } }, { id: 'quantize', type: 'quantization', enabled: true, params: { levels: 8 } }]), prompts: ['Undersample on purpose.', 'Compare 4 and 32 levels.'], relatedConcepts: ['Nyquist', 'PCM', 'SNR'],
  },
  ...antennaTopics,
];

export function getTopicDefinition(id) {
  return topics.find((topic) => topic.id === id) ?? null;
}
