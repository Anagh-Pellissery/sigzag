import test from 'node:test';
import assert from 'node:assert/strict';

import { createPlaygroundState, playgroundReducer } from './playgroundReducer.js';

test('selecting a preset synchronizes the formula and the wave builder', () => {
  const state = playgroundReducer(createPlaygroundState(), {
    type: 'selectPreset',
    preset: { type: 'gaussian', amplitude: 1.5, center: 0, sigma: 0.5 },
  });
  assert.match(state.formula, /gaussian/);
  assert.equal(state.recipeInSync, true);
  assert.equal(state.recipe.layers[0].shape, 'gaussian');
  assert.equal(state.preset.type, 'gaussian');
  assert.deepEqual(state.ast, state.lastValidAst);
});

test('a hand-typed formula marks the wave builder out of sync but keeps the last recipe', () => {
  const start = createPlaygroundState();
  const typed = playgroundReducer(start, { type: 'setFormula', value: 'sqrt(abs(t))' });
  assert.equal(typed.error, null);
  assert.equal(typed.recipeInSync, false);
  assert.deepEqual(typed.recipe, start.recipe);
  const back = playgroundReducer(typed, { type: 'setRecipe' });
  assert.equal(back.recipeInSync, true);
  assert.match(back.formula, /sin/);
});

test('editing waves updates the formula, the active signal, and the preset highlight', () => {
  const start = createPlaygroundState();
  const recipe = { ...start.recipe, layers: [...start.recipe.layers, { id: 'wave-2', shape: 'sine', amplitude: 0.25, frequency: 7, width: 0.5, delay: 0 }] };
  const state = playgroundReducer(start, { type: 'setRecipe', recipe });
  assert.equal(state.editorMode, 'blocks');
  assert.match(state.formula, /0\.25 \* sin\(2 \* pi \* 7 \* t\)/);
  assert.equal(state.preset, null, 'two waves are no longer a single preset');
  assert.deepEqual(state.ast, state.lastValidAst);
  const single = playgroundReducer(state, { type: 'setRecipe', recipe: start.recipe });
  assert.equal(single.preset.type, 'sine');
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
