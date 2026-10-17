const number = (value) => ({ type: 'number', value });
const symbol = (name) => ({ type: 'symbol', name });
const binary = (operator, left, right) => ({ type: 'binary', operator, left, right });
const call = (name, ...args) => ({ type: 'call', name, args });

const product = (...nodes) => nodes.reduce((left, right) => binary('*', left, right));
const sum = (...nodes) => nodes.reduce((left, right) => binary('+', left, right));
const angularArgument = (frequency, phase = 0) => sum(product(number(2), symbol('pi'), number(frequency), symbol('t')), number(phase));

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

export function blocksToAst(block) {
  if (!block || typeof block !== 'object') throw new TypeError('A signal block is required.');
  switch (block.type) {
    case 'constant': return number(block.value ?? 0);
    case 'time': return symbol('t');
    case 'preset': return presetToAst(block.preset);
    case 'function': return call(block.name, ...(block.args ?? []).map(blocksToAst));
    case 'add': return binary('+', blocksToAst(block.left), blocksToAst(block.right));
    case 'multiply': return binary('*', blocksToAst(block.left), blocksToAst(block.right));
    case 'scale': return binary('*', number(block.factor ?? 1), blocksToAst(block.signal));
    case 'timeShift': return replaceTime(blocksToAst(block.signal), binary('-', symbol('t'), number(block.amount ?? 0)));
    case 'timeScale': return replaceTime(blocksToAst(block.signal), product(number(block.factor ?? 1), symbol('t')));
    case 'gate': return binary('*', blocksToAst(block.signal), call('pulse', symbol('t'), number(block.width ?? 1)));
    default: throw new TypeError(`Unsupported block type “${block.type}”.`);
  }
}

function replaceTime(ast, replacement) {
  if (ast.type === 'symbol' && ast.name === 't') return replacement;
  if (ast.type === 'binary') return { ...ast, left: replaceTime(ast.left, replacement), right: replaceTime(ast.right, replacement) };
  if (ast.type === 'unary') return { ...ast, argument: replaceTime(ast.argument, replacement) };
  if (ast.type === 'call') return { ...ast, args: ast.args.map((argument) => replaceTime(argument, replacement)) };
  return ast;
}

export function astToBlocks(ast) {
  const convert = (node) => {
    if (node.type === 'number') return { type: 'constant', value: node.value };
    if (node.type === 'symbol' && node.name === 't') return { type: 'time' };
    if (node.type === 'symbol' && node.name === 'pi') return { type: 'constant', value: Math.PI };
    if (node.type === 'symbol' && node.name === 'e') return { type: 'constant', value: Math.E };
    if (node.type === 'unary' && node.operator === '-') return { type: 'scale', factor: -1, signal: convert(node.argument) };
    if (node.type === 'binary' && node.operator === '+') return { type: 'add', left: convert(node.left), right: convert(node.right) };
    if (node.type === 'binary' && node.operator === '-') return { type: 'add', left: convert(node.left), right: { type: 'scale', factor: -1, signal: convert(node.right) } };
    if (node.type === 'binary' && node.operator === '*') return { type: 'multiply', left: convert(node.left), right: convert(node.right) };
    if (node.type === 'call' && ['sin', 'cos', 'abs', 'exp', 'square', 'triangle', 'pulse', 'step', 'sinc', 'gaussian'].includes(node.name)) {
      return { type: 'function', name: node.name, args: node.args.map(convert) };
    }
    throw new TypeError(node.name ?? node.operator ?? node.type);
  };

  try {
    return { ok: true, blocks: convert(ast) };
  } catch (error) {
    return { ok: false, reason: `The ${error.message} expression does not have a direct visual block yet.` };
  }
}
