import test from 'node:test';
import assert from 'node:assert/strict';

import { defaultParams, experiments, operationCatalog, operationCategories, operationSummary } from './operationCatalog.js';
import { applyTransformPipeline } from './transformPipeline.js';
import { createPlaygroundState, playgroundReducer } from './playgroundReducer.js';
import { runSignalEngine } from './signalEngine.js';
import { niceCeil, ticks } from './plotScale.js';

const sine = Array.from({ length: 64 }, (_, index) => [index / 32 - 1, Math.sin(2 * Math.PI * 2 * (index / 32 - 1))]);

test('every catalog operation is implemented by the pipeline and has teaching text', () => {
  const categories = new Set(operationCategories.map(([id]) => id));
  for (const [type, entry] of Object.entries(operationCatalog)) {
    assert.ok(categories.has(entry.category), `${type} category`);
    for (const field of ['label', 'formula', 'description', 'notice']) assert.ok(entry[field], `${type}.${field}`);
    const { warnings } = applyTransformPipeline(sine, [{ type, enabled: true, params: defaultParams(type) }]);
    assert.deepEqual(warnings, [], `${type} runs without warnings`);
    assert.ok(operationSummary({ type, params: defaultParams(type) }).length > 0);
  }
});

test('numeric defaults sit inside their slider ranges', () => {
  for (const [type, entry] of Object.entries(operationCatalog)) {
    for (const [name, spec] of Object.entries(entry.params ?? {})) {
      assert.ok(spec.default >= spec.min && spec.default <= spec.max, `${type}.${name}`);
    }
  }
});

test('sampling can be slow enough to alias a 6 Hz tone at the default resolution', () => {
  const rate = 511 / 2; // 512 points over [-1, 1]
  assert.ok(rate / operationCatalog.sampling.params.every.max < 12);
});

test('loading an experiment assigns stable step ids and runs cleanly', () => {
  for (const experiment of experiments) {
    const state = playgroundReducer(createPlaygroundState(), { type: 'loadExperiment', experiment });
    assert.equal(state.experimentId, experiment.id);
    assert.deepEqual(state.operations.map(({ id }) => id), experiment.operations.map((_, index) => `operation-${index + 1}`));
    const result = runSignalEngine({ ast: state.lastValidAst, domain: state.domain, resolution: state.resolution, operations: state.operations });
    assert.ok(result.outputPoints.some(([, y]) => Number.isFinite(y)), experiment.id);
    const added = playgroundReducer(state, { type: 'addOperation', operation: { type: 'noise', enabled: true, params: defaultParams('noise') } });
    assert.equal(new Set(added.operations.map(({ id }) => id)).size, added.operations.length, 'ids stay unique');
  }
});

test('focusing a step returns the signal just before and after it', () => {
  const state = createPlaygroundState({ preset: { type: 'sine', amplitude: 1, frequency: 2 }, operations: [
    { type: 'amplitude', enabled: true, params: { factor: 2 } },
    { type: 'amplitude', enabled: true, params: { factor: 3 } },
  ] });
  const result = runSignalEngine({ ast: state.lastValidAst, operations: state.operations, focusIndex: 1 });
  assert.ok(Math.abs(result.focus.beforeMetrics.peak - 2) < 0.02);
  assert.ok(Math.abs(result.focus.afterMetrics.peak - 6) < 0.05);
  assert.ok(Math.abs(result.dominant.input - 2) < 0.6);
  assert.equal(runSignalEngine({ ast: state.lastValidAst, operations: state.operations, focusIndex: 9 }).focus, null);
});

test('axis helpers produce round, readable values', () => {
  assert.equal(niceCeil(1.07), 1.2);
  assert.equal(niceCeil(7), 8);
  assert.equal(niceCeil(0), 1);
  assert.deepEqual(ticks([-1, 1], 4), [-1, -0.5, 0, 0.5, 1]);
  assert.deepEqual(ticks([0, 20], 4), [0, 5, 10, 15, 20]);
});
