// A beginner-friendly way to build a signal: add simple waves together.
//   x(t) = wave 1 + wave 2 + … (+ offset), optionally kept only inside a window.
// The recipe is converted into the same safe AST the formula editor produces.

const number = (value) => ({ type: 'number', value });
const symbol = (name) => ({ type: 'symbol', name });
const binary = (operator, left, right) => ({ type: 'binary', operator, left, right });
const call = (name, ...args) => ({ type: 'call', name, args });
const round = (value, digits = 4) => Number(Number(value).toFixed(digits));

export const MAX_LAYERS = 5;

export const SHAPES = {
  sine: { label: 'Sine', periodic: true, hint: 'A smooth, pure tone' },
  cosine: { label: 'Cosine', periodic: true, hint: 'A sine that starts at its peak' },
  square: { label: 'Square', periodic: true, hint: 'Jumps between +1 and −1' },
  triangle: { label: 'Triangle', periodic: true, hint: 'Rises and falls in straight lines' },
  pulse: { label: 'Pulse', periodic: false, hint: 'On for a short time, otherwise 0' },
  gaussian: { label: 'Bump', periodic: false, hint: 'A smooth bell-shaped bump' },
  sinc: { label: 'Sinc', periodic: false, hint: 'A ripple that fades out on both sides' },
  step: { label: 'Step', periodic: false, hint: 'Switches on and stays on' },
};

export const LAYER_COLORS = ['#00f0ff', '#ffbf48', '#3bf3a1', '#ff7aa8', '#9b7bff'];

export const shapeHasWidth = (shape) => ['pulse', 'gaussian', 'sinc'].includes(shape);
const FWHM = 2 * Math.sqrt(2 * Math.log(2)); // gaussian: width at half height = FWHM · σ

export function createLayer(id, shape = 'sine', overrides = {}) {
  return { id, shape, amplitude: 1, frequency: 1, width: 0.5, delay: 0, ...overrides };
}

export function createRecipe(layers = [createLayer('wave-1')]) {
  return { layers, offset: 0, windowOn: false, windowWidth: 1, nextId: layers.length + 1 };
}

const timeMinus = (delay) => (Math.abs(delay) < 1e-9 ? symbol('t') : binary(delay > 0 ? '-' : '+', symbol('t'), number(round(Math.abs(delay)))));

function shapeAst(layer) {
  const t = timeMinus(layer.delay ?? 0);
  const angle = () => binary('*', binary('*', binary('*', number(2), symbol('pi')), number(round(layer.frequency))), t);
  switch (layer.shape) {
    case 'cosine': return call('cos', angle());
    case 'square': return call('square', angle());
    case 'triangle': return call('triangle', angle());
    case 'pulse': return call('pulse', t, number(round(layer.width)));
    case 'gaussian': return call('gaussian', t, number(round(layer.width / FWHM)));
    case 'sinc': return call('sinc', binary('*', number(round(2 / layer.width)), t));
    case 'step': return call('step', t);
    case 'sine':
    default: return call('sin', angle());
  }
}

export function layerToAst(layer) {
  const shape = shapeAst(layer);
  const amplitude = round(layer.amplitude);
  return amplitude === 1 ? shape : binary('*', number(amplitude), shape);
}

export function recipeToAst(recipe) {
  const terms = recipe.layers.map(layerToAst);
  let ast = terms.length ? terms.reduce((left, right) => binary('+', left, right)) : number(0);
  const offset = round(recipe.offset ?? 0);
  if (offset) ast = binary(offset > 0 ? '+' : '-', ast, number(Math.abs(offset)));
  if (recipe.windowOn) ast = binary('*', ast, call('pulse', symbol('t'), number(round(recipe.windowWidth))));
  return ast;
}

// Map a preset from the Presets tab into a one-wave recipe (null when it has no block equivalent).
export function recipeFromPreset(preset = {}) {
  const base = { amplitude: preset.amplitude ?? 1, frequency: preset.frequency ?? 1 };
  switch (preset.type) {
    case 'sine': case 'cosine': case 'square': case 'triangle':
      return createRecipe([createLayer('wave-1', preset.type, base)]);
    case 'pulse': return createRecipe([createLayer('wave-1', 'pulse', { ...base, width: preset.width ?? 1, delay: preset.center ?? 0 })]);
    case 'gaussian': return createRecipe([createLayer('wave-1', 'gaussian', { ...base, width: round((preset.sigma ?? 1) * FWHM, 3), delay: preset.center ?? 0 })]);
    case 'impulse': return createRecipe([createLayer('wave-1', 'gaussian', { ...base, width: round((preset.width ?? 0.06) * FWHM, 3), delay: preset.center ?? 0 })]);
    case 'sinc': return createRecipe([createLayer('wave-1', 'sinc', { ...base, width: round(2 / (preset.frequency ?? 1), 2) })]);
    case 'step': return createRecipe([createLayer('wave-1', 'step', { ...base, delay: preset.at ?? 0 })]);
    default: return null;
  }
}

// The reverse: a single, unshifted wave can still be shown as a highlighted preset.
export function presetFromRecipe(recipe) {
  if (recipe.layers.length !== 1 || recipe.offset || recipe.windowOn) return null;
  const [layer] = recipe.layers;
  if (layer.delay) return null;
  const base = { type: layer.shape, amplitude: layer.amplitude };
  if (SHAPES[layer.shape].periodic) return { ...base, frequency: layer.frequency, phase: 0 };
  if (layer.shape === 'pulse') return { ...base, width: layer.width, center: 0 };
  if (layer.shape === 'gaussian') return { ...base, sigma: round(layer.width / FWHM), center: 0 };
  if (layer.shape === 'sinc') return { ...base, frequency: round(2 / layer.width) };
  return { ...base, at: 0 };
}

export function describeLayer(layer) {
  const parts = [SHAPES[layer.shape]?.label ?? layer.shape, `height ${layer.amplitude}`];
  if (SHAPES[layer.shape]?.periodic) parts.push(`${layer.frequency} Hz`);
  if (shapeHasWidth(layer.shape)) parts.push(`${layer.width} s wide`);
  if (layer.delay) parts.push(`delayed ${layer.delay} s`);
  return parts.join(' · ');
}

const sines = (pairs) => pairs.map(([frequency, amplitude], index) => createLayer(`wave-${index + 1}`, 'sine', { frequency, amplitude }));

export const recipeTemplates = [
  { id: 'two-tones', title: 'Two tones', hint: 'A low note plus a quieter high note', build: () => createRecipe(sines([[2, 1], [7, 0.5]])) },
  { id: 'square', title: 'Square from sines', hint: 'Odd harmonics at 1, 3, 5, 7 Hz add up to a square', build: () => createRecipe(sines([[1, 1], [3, 0.33], [5, 0.2], [7, 0.14]])) },
  { id: 'beats', title: 'Beats', hint: '5 Hz + 6 Hz: the loudness pulses once per second', build: () => createRecipe(sines([[5, 0.7], [6, 0.7]])) },
  {
    id: 'echo', title: 'Pulse and echo', hint: 'A pulse followed by a weaker, delayed copy',
    build: () => createRecipe([createLayer('wave-1', 'pulse', { width: 0.3, delay: -0.4 }), createLayer('wave-2', 'pulse', { width: 0.3, delay: 0.3, amplitude: 0.5 })]),
  },
];
