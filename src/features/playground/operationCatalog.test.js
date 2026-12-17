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

test('time-based convolution kernels: unit area, centred, and sized in seconds', async () => {
  const { buildTimeKernel } = await import('./transformPipeline.js');
  const dt = 2 / 511;
  for (const shape of ['box', 'triangle', 'gaussian']) {
    const taps = buildTimeKernel(shape, 0.4, dt);
    assert.ok(Math.abs(taps.reduce((sum, [, weight]) => sum + weight, 0) - 1) < 1e-9, `${shape} keeps the level`);
    const centre = taps.reduce((sum, [offset, weight]) => sum + offset * weight, 0);
    assert.ok(Math.abs(centre) <= 0.5, `${shape} adds no delay`);
  }
  assert.deepEqual(buildTimeKernel('echo', 0.4, dt).map(([offset]) => offset), [0, Math.round(0.4 / dt)]);
});

test('the Convolution topic starter visibly changes its input (regression)', async () => {
  const { getTopicDefinition } = await import('../studio/topicCatalog.js');
  const state = createPlaygroundState(getTopicDefinition('convolution').playgroundStarter);
  const result = runSignalEngine({ ast: state.lastValidAst, domain: state.domain, resolution: state.resolution, operations: state.operations });
  const changed = result.inputPoints.reduce((max, [, y], i) => Math.max(max, Math.abs(y - result.outputPoints[i][1])), 0);
  assert.ok(changed > 0.3, `largest change between input and output is ${changed}`);
  // pulse ⊛ box: the output edges ramp instead of jumping (the classic trapezoid)
  const at = (t) => result.outputPoints[Math.round(((t + 1) / 2) * (state.resolution - 1))][1];
  assert.ok(at(0) > 0.95 && at(-0.4) > 0.3 && at(-0.4) < 0.7 && at(-0.75) < 0.05);
});
