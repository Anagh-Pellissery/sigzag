const DEFAULT_TOKEN_LIMIT = 512;

export class TokenizeError extends Error {
  constructor(message, index) {
    super(message);
    this.name = 'TokenizeError';
    this.index = index;
  }
}

export function tokenize(source, limits = {}) {
  const maxTokens = limits.maxTokens ?? DEFAULT_TOKEN_LIMIT;
  const tokens = [];
  let index = 0;

  const add = (type, value, at) => {
    if (tokens.length >= maxTokens) {
      throw new TokenizeError(`Expression exceeds the token limit of ${maxTokens}.`, at);
    }
    tokens.push({ type, value, index: at });
  };

  while (index < source.length) {
    const char = source[index];
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }

    if (/[0-9.]/.test(char)) {
      const match = source.slice(index).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!match) throw new TokenizeError(`Unexpected character “${char}”.`, index);
      const numericValue = Number(match[0]);
      if (!Number.isFinite(numericValue)) throw new TokenizeError('Number is outside the supported range.', index);
      add('number', numericValue, index);
      index += match[0].length;
      continue;
    }

    if (/[A-Za-z_]/.test(char)) {
      const match = source.slice(index).match(/^[A-Za-z_][A-Za-z0-9_]*/)[0];
      add('identifier', match, index);
      index += match.length;
      continue;
    }

    if ('+-*/^'.includes(char)) {
      add('operator', char, index);
      index += 1;
      continue;
    }

    if (char === '(' || char === ')' || char === ',') {
      add('punctuation', char, index);
      index += 1;
      continue;
    }

    throw new TokenizeError(`Unexpected character “${char}”.`, index);
  }

  tokens.push({ type: 'eof', value: '', index: source.length });
  return tokens;
}
