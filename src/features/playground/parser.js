import { tokenize, TokenizeError } from './tokenize.js';

const CONSTANTS = new Set(['t', 'pi', 'e']);
const FUNCTIONS = new Set(['sin', 'cos', 'abs', 'exp', 'sqrt', 'square', 'triangle', 'pulse', 'step', 'sinc', 'gaussian']);
const ARITY = {
  sin: [1, 1], cos: [1, 1], abs: [1, 1], exp: [1, 1], sqrt: [1, 1],
  square: [1, 1], triangle: [1, 1], pulse: [1, 2], step: [1, 1], sinc: [1, 1], gaussian: [1, 2],
};

export class SignalSyntaxError extends Error {
  constructor(message, index, suggestion) {
    super(message);
    this.name = 'SignalSyntaxError';
    this.index = index;
    if (suggestion) this.suggestion = suggestion;
  }
}

function editDistance(left, right) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const previous = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1));
      diagonal = previous;
    }
  }
  return row[right.length];
}

function nearestFunction(name) {
  const ranked = [...FUNCTIONS].map((candidate) => [editDistance(name, candidate), candidate]).sort((a, b) => a[0] - b[0]);
  return ranked[0][0] <= 2 ? ranked[0][1] : undefined;
}

export function parseSignalExpression(source, limits = {}) {
  const maxDepth = limits.maxDepth ?? 48;
  let tokens;
  try {
    tokens = tokenize(source, limits);
  } catch (error) {
    if (error instanceof TokenizeError) throw new SignalSyntaxError(error.message, error.index);
    throw error;
  }

  let cursor = 0;
  let nesting = 0;
  const current = () => tokens[cursor];
  const advance = () => tokens[cursor++];
  const is = (type, value) => current().type === type && (value === undefined || current().value === value);

  const enter = (index) => {
    nesting += 1;
    if (nesting > maxDepth) throw new SignalSyntaxError(`Expression exceeds the depth limit of ${maxDepth}.`, index);
  };
  const leave = () => { nesting -= 1; };

  const parsePrimary = () => {
    const token = current();
    if (is('number')) {
      advance();
      return { type: 'number', value: token.value };
    }
    if (is('identifier')) {
      advance();
      const name = token.value;
      if (is('punctuation', '(')) {
        if (!FUNCTIONS.has(name)) {
          const suggestion = nearestFunction(name);
          throw new SignalSyntaxError(`Unknown function “${name}”.${suggestion ? ` Try “${suggestion}”.` : ''}`, token.index, suggestion);
        }
        advance();
        enter(token.index);
        const args = [];
        if (!is('punctuation', ')')) {
          args.push(parseAdditive());
          while (is('punctuation', ',')) {
            advance();
            args.push(parseAdditive());
          }
        }
        if (!is('punctuation', ')')) {
          leave();
          throw new SignalSyntaxError('Missing closing parenthesis.', current().index);
        }
        advance();
        leave();
        const [minimum, maximum] = ARITY[name];
        if (args.length < minimum || args.length > maximum) {
          throw new SignalSyntaxError(`${name} expects ${minimum === maximum ? minimum : `${minimum} or ${maximum}`} argument${maximum === 1 ? '' : 's'}.`, token.index);
        }
        return { type: 'call', name, args };
      }
      if (!CONSTANTS.has(name)) throw new SignalSyntaxError(`Unknown identifier “${name}”.`, token.index);
      return { type: 'symbol', name };
    }
    if (is('punctuation', '(')) {
      const opening = advance();
      enter(opening.index);
      const expression = parseAdditive();
      if (!is('punctuation', ')')) {
        leave();
        throw new SignalSyntaxError('Missing closing parenthesis.', current().index);
      }
      advance();
      leave();
      return expression;
    }
    throw new SignalSyntaxError(token.type === 'eof' ? 'Expected an expression.' : `Unexpected token “${token.value}”.`, token.index);
  };

  const parsePower = () => {
    const left = parsePrimary();
    if (is('operator', '^')) {
      advance();
      return { type: 'binary', operator: '^', left, right: parseUnary() };
    }
    return left;
  };

  function parseUnary() {
    if (is('operator', '+') || is('operator', '-')) {
      const operator = advance().value;
      return { type: 'unary', operator, argument: parseUnary() };
    }
    return parsePower();
  }

  const parseMultiplicative = () => {
    let expression = parseUnary();
    while (is('operator', '*') || is('operator', '/')) {
      const operator = advance().value;
      expression = { type: 'binary', operator, left: expression, right: parseUnary() };
    }
    return expression;
  };

  function parseAdditive() {
    let expression = parseMultiplicative();
    while (is('operator', '+') || is('operator', '-')) {
      const operator = advance().value;
      expression = { type: 'binary', operator, left: expression, right: parseMultiplicative() };
    }
    return expression;
  }

  const ast = parseAdditive();
  if (!is('eof')) throw new SignalSyntaxError(`Unexpected token “${current().value}”.`, current().index);

  const validateDepth = (node, depth = 1) => {
    if (depth > maxDepth) throw new SignalSyntaxError(`Expression exceeds the depth limit of ${maxDepth}.`, source.length);
    if (node.type === 'binary') {
      validateDepth(node.left, depth + 1);
      validateDepth(node.right, depth + 1);
    } else if (node.type === 'unary') validateDepth(node.argument, depth + 1);
    else if (node.type === 'call') node.args.forEach((argument) => validateDepth(argument, depth + 1));
  };
  validateDepth(ast);
  return ast;
}
