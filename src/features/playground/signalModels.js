const number = (value) => ({ type: 'number', value });
const symbol = (name) => ({ type: 'symbol', name });
const binary = (operator, left, right) => ({ type: 'binary', operator, left, right });
const call = (name, ...args) => ({ type: 'call', name, args });

const product = (...nodes) => nodes.reduce((left, right) => binary('*', left, right));
const sum = (...nodes) => nodes.reduce((left, right) => binary('+', left, right));
const angularArgument = (frequency, phase = 0) => {
  const angle = product(number(2), symbol('pi'), number(frequency), symbol('t'));
  return phase ? sum(angle, number(phase)) : angle;
};

export function presetToAst(preset = {}) {
  const amplitude = Number.isFinite(preset.amplitude) ? preset.amplitude : 1;
  const frequency = Number.isFinite(preset.frequency) ? preset.frequency : 1;
  const phase = Number.isFinite(preset.phase) ? preset.phase : 0;
  let signal;

  switch (preset.type) {
    case 'cosine': signal = call('cos', angularArgument(frequency, phase)); break;
    case 'square': signal = call('square', angularArgument(frequency, phase)); break;
    case 'triangle': signal = call('triangle', angularArgument(frequency, phase)); break;
    case 'impulse': signal = call('gaussian', binary('-', symbol('t'), number(preset.center ?? 0)), number(preset.width ?? 0.06)); break;
    case 'exponential': signal = call('exp', product(number(preset.rate ?? -1), symbol('t'))); break;
    case 'gaussian': signal = call('gaussian', binary('-', symbol('t'), number(preset.center ?? 0)), number(preset.sigma ?? 1)); break;
    case 'sinc': signal = call('sinc', product(number(frequency), symbol('t'))); break;
    case 'step': signal = call('step', binary('-', symbol('t'), number(preset.at ?? 0))); break;
    case 'pulse': signal = call('pulse', binary('-', symbol('t'), number(preset.center ?? 0)), number(preset.width ?? 1)); break;
    case 'sine':
    default: signal = call('sin', angularArgument(frequency, phase)); break;
  }
  return amplitude === 1 ? signal : product(number(amplitude), signal);
}
