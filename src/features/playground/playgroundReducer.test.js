import test from 'node:test';
import assert from 'node:assert/strict';

import { createPlaygroundState, playgroundReducer } from './playgroundReducer.js';

test('selecting a preset synchronizes formula and visual blocks', () => {
  const state = playgroundReducer(createPlaygroundState(), {
    type: 'selectPreset',
    preset: { type: 'gaussian', amplitude: 1.5, center: 0, sigma: 0.5 },
  });
  assert.match(state.formula, /gaussian/);
  assert.equal(state.blocksAvailable, true);
  assert.equal(state.preset.type, 'gaussian');
  assert.deepEqual(state.ast, state.lastValidAst);
});

test('supported formula synchronizes blocks while unsupported formula explains why', () => {
  const supported = playgroundReducer(createPlaygroundState(), { type: 'setFormula', value: 'sin(2 * pi * t) + 0.5' });
  assert.equal(supported.error, null);
  assert.equal(supported.blocksAvailable, true);

  const unsupported = playgroundReducer(supported, { type: 'setFormula', value: 'sqrt(abs(t))' });
  assert.equal(unsupported.error, null);
  assert.equal(unsupported.blocksAvailable, false);
  assert.match(unsupported.blockReason, /sqrt/i);
});

test('visual block edits synchronize the formula and active AST', () => {
  const blocks = {
    type: 'add',
    left: { type: 'preset', preset: { type: 'sine', frequency: 2 } },
    right: { type: 'constant', value: 0.25 },
  };
  const state = playgroundReducer(createPlaygroundState(), { type: 'setBlocks', blocks });
  assert.equal(state.blocksAvailable, true);
  assert.match(state.formula, /sin/);
  assert.match(state.formula, /0\.25/);
  assert.deepEqual(state.ast, state.lastValidAst);
});

test('block wrapping preserves the current tree and keeps Blocks mode active', () => {
  let state = playgroundReducer(createPlaygroundState(), { type: 'setFormula', value: '2 * cos(2 * pi * 3 * t)' });
  const original = state.blocks;
  state = playgroundReducer(state, { type: 'wrapBlocks', wrapper: 'add' });
  assert.equal(state.editorMode, 'blocks');
  assert.deepEqual(state.blocks.left, original);
  state = playgroundReducer(state, { type: 'wrapBlocks', wrapper: 'multiply' });
  assert.deepEqual(state.blocks.left.left, original);
});

test('invalid formula preserves the last valid signal and announces one located error', () => {
  const valid = playgroundReducer(createPlaygroundState(), { type: 'setFormula', value: 'sin(t)' });
  const invalid = playgroundReducer(valid, { type: 'setFormula', value: 'sin(t' });
  assert.equal(invalid.formula, 'sin(t');
  assert.deepEqual(invalid.ast, valid.ast);
  assert.deepEqual(invalid.lastValidAst, valid.lastValidAst);
  assert.equal(invalid.error.index, 5);
  assert.match(invalid.error.announcement, /position 5/i);
});

test('pipeline actions add, reorder, bypass, edit, and remove serializable operations', () => {
  let state = createPlaygroundState();
  state = playgroundReducer(state, { type: 'addOperation', operation: { id: 'a', type: 'amplitude', enabled: true, params: { factor: 2 } } });
  state = playgroundReducer(state, { type: 'addOperation', operation: { id: 'n', type: 'noise', enabled: true, params: { amplitude: 0.1 } } });
  state = playgroundReducer(state, { type: 'moveOperation', id: 'n', direction: -1 });
  assert.deepEqual(state.operations.map(({ id }) => id), ['n', 'a']);
  state = playgroundReducer(state, { type: 'toggleOperation', id: 'n' });
  assert.equal(state.operations[0].enabled, false);
  state = playgroundReducer(state, { type: 'updateOperation', id: 'a', params: { factor: 4 } });
  assert.equal(state.operations[1].params.factor, 4);
  state = playgroundReducer(state, { type: 'removeOperation', id: 'n' });
  assert.deepEqual(state.operations.map(({ id }) => id), ['a']);
  assert.doesNotThrow(() => JSON.stringify(state));
});

test('operation formula and kernel edits retain the last valid configuration', () => {
  let state = createPlaygroundState({ operations: [
    { id: 'add', type: 'add', enabled: true, params: { formula: 'sin(t)' } },
    { id: 'kernel', type: 'convolution', enabled: true, params: { kernel: [0.5, 0.5] } },
  ] });
  state = playgroundReducer(state, { type: 'updateOperationFormula', id: 'add', value: 'cos(2*t)' });
  assert.equal(state.operations[0].params.formula, 'cos(2*t)');
  assert.ok(state.operations[0].params.ast);
  state = playgroundReducer(state, { type: 'updateOperationFormula', id: 'add', value: 'sinn(t)' });
  assert.equal(state.operations[0].params.formula, 'cos(2*t)');
  assert.match(state.operations[0].error, /unknown function/i);
  state = playgroundReducer(state, { type: 'updateOperationKernel', id: 'kernel', value: '0.2, nope, 0.2' });
  assert.deepEqual(state.operations[1].params.kernel, [0.5, 0.5]);
  assert.match(state.operations[1].error, /numbers/i);
});

test('reset restores the exact starter configuration', () => {
  const starter = {
    preset: { type: 'square', amplitude: 1, frequency: 2 },
    operations: [{ id: 'sample', type: 'sampling', enabled: true, params: { every: 3 } }],
    domain: [-2, 2],
    resolution: 320,
  };
  const initial = createPlaygroundState(starter);
  const changed = playgroundReducer(initial, { type: 'setFormula', value: 'cos(t)' });
  assert.deepEqual(playgroundReducer(changed, { type: 'reset' }), initial);
});
