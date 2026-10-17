import test from 'node:test';
import assert from 'node:assert/strict';

import { tokenize } from './tokenize.js';
import { parseSignalExpression, SignalSyntaxError } from './parser.js';
import { evaluateSignalAst } from './evaluate.js';

const value = (source, t = 0) => evaluateSignalAst(parseSignalExpression(source), t);

test('operator precedence, powers, unary signs, and parentheses are mathematical', () => {
  assert.equal(value('1 + 2 * 3'), 7);
  assert.equal(value('2 ^ 3 ^ 2'), 512);
  assert.equal(value('-2 ^ 2'), -4);
  assert.equal(value('(-2) ^ 2'), 4);
  assert.equal(value('--3'), 3);
});

test('variable and constants evaluate without browser globals', () => {
  assert.ok(Math.abs(value('sin(pi * t) + e', 0.5) - (1 + Math.E)) < 1e-12);
});

test('every approved function and signal helper evaluates with stable semantics', () => {
  assert.equal(value('sin(0) + cos(0) + abs(-2) + exp(0) + sqrt(4)'), 6);
  assert.equal(value('square(pi / 2)'), 1);
  assert.ok(Math.abs(value('triangle(pi / 2)') - 1) < 1e-12);
  assert.equal(value('pulse(0, 2)'), 1);
  assert.equal(value('pulse(2, 2)'), 0);
  assert.equal(value('step(-0.01)'), 0);
  assert.equal(value('step(0)'), 1);
  assert.equal(value('sinc(0)'), 1);
  assert.ok(Math.abs(value('gaussian(1, 1)') - Math.exp(-0.5)) < 1e-12);
});

test('tokenizer exposes source positions for parser diagnostics', () => {
  assert.deepEqual(tokenize('t + 12').map(({ type, value: tokenValue, index }) => [type, tokenValue, index]), [
    ['identifier', 't', 0],
    ['operator', '+', 2],
    ['number', 12, 4],
    ['eof', '', 6],
  ]);
});

test('unclosed parentheses report the end position', () => {
  assert.throws(
    () => parseSignalExpression('(1 + 2'),
    (error) => error instanceof SignalSyntaxError && error.index === 6 && /closing parenthesis/i.test(error.message),
  );
});

test('unknown function suggests the nearest approved spelling', () => {
  assert.throws(
    () => parseSignalExpression('sinn(t)'),
    (error) => error instanceof SignalSyntaxError && error.index === 0 && error.suggestion === 'sin',
  );
});

test('script-like syntax and unknown identifiers are rejected at their location', () => {
  for (const source of ['t.constructor', 't[0]', 't;alert(1)', '"t"', "'t'", 'constructor(1)']) {
    assert.throws(() => parseSignalExpression(source), SignalSyntaxError, source);
  }
  assert.throws(
    () => parseSignalExpression('secret + 1'),
    (error) => error instanceof SignalSyntaxError && error.index === 0 && /unknown identifier/i.test(error.message),
  );
});

test('token budget rejects expressions above 512 tokens', () => {
  const source = `${'1+'.repeat(256)}1`;
  assert.throws(
    () => parseSignalExpression(source),
    (error) => error instanceof SignalSyntaxError && /token limit/i.test(error.message),
  );
});

test('AST depth above 48 is rejected before evaluation', () => {
  const source = `${'('.repeat(49)}t${')'.repeat(49)}`;
  assert.throws(
    () => parseSignalExpression(source),
    (error) => error instanceof SignalSyntaxError && /depth limit/i.test(error.message),
  );
});

test('parser output is plain serializable data', () => {
  const ast = parseSignalExpression('2 * sin(t)');
  assert.deepEqual(JSON.parse(JSON.stringify(ast)), ast);
});
