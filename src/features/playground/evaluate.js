const OPERATORS = {
  '+': (left, right) => left + right,
  '-': (left, right) => left - right,
  '*': (left, right) => left * right,
  '/': (left, right) => left / right,
  '^': (left, right) => left ** right,
};

const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  abs: Math.abs,
  exp: Math.exp,
  sqrt: Math.sqrt,
  square: (x) => (Math.sin(x) >= 0 ? 1 : -1),
  triangle: (x) => (2 / Math.PI) * Math.asin(Math.sin(x)),
  pulse: (x, width = 1) => (Math.abs(x) <= Math.abs(width) / 2 ? 1 : 0),
  step: (x) => (x >= 0 ? 1 : 0),
  sinc: (x) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)),
  gaussian: (x, sigma = 1) => Math.exp(-0.5 * (x / sigma) ** 2),
};

export function evaluateSignalAst(ast, t) {
  switch (ast.type) {
    case 'number': return ast.value;
    case 'symbol':
      if (ast.name === 't') return t;
      if (ast.name === 'pi') return Math.PI;
      if (ast.name === 'e') return Math.E;
      break;
    case 'unary': return ast.operator === '-' ? -evaluateSignalAst(ast.argument, t) : evaluateSignalAst(ast.argument, t);
    case 'binary': return OPERATORS[ast.operator](evaluateSignalAst(ast.left, t), evaluateSignalAst(ast.right, t));
    case 'call': return FUNCTIONS[ast.name](...ast.args.map((argument) => evaluateSignalAst(argument, t)));
    default: break;
  }
  throw new TypeError('Unsupported signal AST node.');
}
