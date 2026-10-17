import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateSignalAst } from './evaluate.js';
import { parseSignalExpression } from './parser.js';
import { astToBlocks, blocksToAst, presetToAst } from './signalModels.js';
import { applyTransformPipeline } from './transformPipeline.js';
import { estimateSpectrum } from './spectrum.js';
import { runSignalEngine } from './signalEngine.js';

const almostEqual = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≈ ${expected}`);

test('sine and Gaussian presets are equivalent to their formulas', () => {
  const cases = [
    [{ type: 'sine', amplitude: 2, frequency: 3, phase: 0.25 }, '2 * sin(2 * pi * 3 * t + 0.25)'],
    [{ type: 'gaussian', amplitude: 1.5, center: 0.2, sigma: 0.4 }, '1.5 * gaussian(t - 0.2, 0.4)'],
  ];
  for (const [preset, formula] of cases) {
    const presetAst = presetToAst(preset);
    const formulaAst = parseSignalExpression(formula);
    for (const t of [-0.5, 0, 0.75]) almostEqual(evaluateSignalAst(presetAst, t), evaluateSignalAst(formulaAst, t));
  }
});

test('supported block trees round-trip and unsupported ASTs return a reason', () => {
  const blocks = {
    type: 'add',
    left: { type: 'scale', factor: 2, signal: { type: 'preset', preset: { type: 'sine', frequency: 1 } } },
    right: { type: 'constant', value: 0.5 },
  };
  const ast = blocksToAst(blocks);
  const result = astToBlocks(ast);
  assert.equal(result.ok, true);
  for (const t of [0, 0.25, 0.5]) almostEqual(evaluateSignalAst(blocksToAst(result.blocks), t), evaluateSignalAst(ast, t));

  const unsupported = astToBlocks(parseSignalExpression('sqrt(t)'));
  assert.equal(unsupported.ok, false);
  assert.match(unsupported.reason, /sqrt/i);
  assert.equal('blocks' in unsupported, false);
});

test('ordered point transforms cover scaling, time operations, arithmetic, and bypass', () => {
  const points = [[0, 1], [1, 2]];
  const operations = [
    { id: 'scale', type: 'amplitude', enabled: true, params: { factor: 2 } },
    { id: 'shift', type: 'timeShift', enabled: true, params: { amount: 1 } },
    { id: 'stretch', type: 'timeScale', enabled: true, params: { factor: 2 } },
    { id: 'add', type: 'add', enabled: true, params: { value: 1 } },
    { id: 'multiply', type: 'multiply', enabled: true, params: { value: 3 } },
    { id: 'ignored', type: 'amplitude', enabled: false, params: { factor: 100 } },
  ];
  assert.deepEqual(applyTransformPipeline(points, operations).points, [[2, 9], [4, 15]]);
});

test('seeded noise is deterministic and quantization stays on requested levels', () => {
  const points = [[0, -1], [1, -0.2], [2, 0.3], [3, 1]];
  const noise = [{ id: 'n', type: 'noise', enabled: true, params: { amplitude: 0.2, seed: 42 } }];
  assert.deepEqual(applyTransformPipeline(points, noise).points, applyTransformPipeline(points, noise).points);

  const quantized = applyTransformPipeline(points, [{ id: 'q', type: 'quantization', enabled: true, params: { levels: 4 } }]).points;
  assert.deepEqual(quantized.map(([, y]) => y), [-1, -1 / 3, 1 / 3, 1]);
});

test('sampling, AM, FM, and convolution produce finite, recognizable output', () => {
  const points = Array.from({ length: 9 }, (_, index) => [index / 8, 1]);
  const sampled = applyTransformPipeline(points, [{ id: 's', type: 'sampling', enabled: true, params: { every: 2 } }]).points;
  assert.deepEqual(sampled.map(([, y]) => y), [1, null, 1, null, 1, null, 1, null, 1]);

  const am = applyTransformPipeline([[0, 0.5]], [{ id: 'am', type: 'am', enabled: true, params: { carrierFrequency: 5, index: 1 } }]).points;
  almostEqual(am[0][1], 1.5);

  const fm = applyTransformPipeline([[0, 0.5], [0.1, 0.5]], [{ id: 'fm', type: 'fm', enabled: true, params: { carrierFrequency: 2, deviation: 1 } }]).points;
  assert.ok(fm.every(([, y]) => Number.isFinite(y)));
  assert.notEqual(fm[0][1], fm[1][1]);

  const convolved = applyTransformPipeline([[0, 1], [1, 2], [2, 3]], [{ id: 'c', type: 'convolution', enabled: true, params: { kernel: [0.5, 0.5] } }]).points;
  assert.deepEqual(convolved.map(([, y]) => y), [0.5, 1.5, 2.5]);
});

test('FM integrates a constant message into the requested frequency deviation', () => {
  const points = Array.from({ length: 9 }, (_, index) => [index / 8, 1]);
  const result = applyTransformPipeline(points, [{ id: 'fm', type: 'fm', enabled: true, params: { carrierFrequency: 0, deviation: 2 } }]).points;
  almostEqual(result[0][1], 1);
  almostEqual(result[1][1], 0);
  almostEqual(result[2][1], -1);
});

test('pipeline order is deterministic and non-commutative', () => {
  const points = [[0, 1]];
  const scale = { id: 'scale', type: 'amplitude', enabled: true, params: { factor: 2 } };
  const add = { id: 'add', type: 'add', enabled: true, params: { value: 1 } };
  assert.equal(applyTransformPipeline(points, [scale, add]).points[0][1], 3);
  assert.equal(applyTransformPipeline(points, [add, scale]).points[0][1], 4);
});

test('non-finite samples become plot gaps with one warning category', () => {
  const result = runSignalEngine({
    ast: parseSignalExpression('1 / t'),
    domain: [-1, 1],
    resolution: 33,
    operations: [],
  });
  assert.deepEqual(result.inputPoints[16], [0, null]);
  assert.ok(result.warnings.some((warning) => /undefined/i.test(warning)));
  assert.ok(result.outputPoints.every(([, y]) => y === null || Number.isFinite(y)));
});

test('engine clamps resolution to 4096 points', () => {
  const result = runSignalEngine({ ast: parseSignalExpression('t'), domain: [-1, 1], resolution: 100_000, operations: [] });
  assert.equal(result.inputPoints.length, 4096);
  assert.ok(result.warnings.some((warning) => /4096/.test(warning)));
});

test('default even resolution detects a singularity between samples', () => {
  const result = runSignalEngine({ ast: parseSignalExpression('1 / t'), domain: [-1, 1], resolution: 512, operations: [] });
  assert.ok(result.inputPoints.some(([, y]) => y === null));
  assert.ok(result.warnings.some((warning) => /between samples/i.test(warning)));
});

test('sampling requests discrete marker rendering', () => {
  const result = runSignalEngine({
    ast: parseSignalExpression('sin(2 * pi * t)'), domain: [0, 1], resolution: 64,
    operations: [{ id: 'sample', type: 'sampling', enabled: true, params: { every: 4 } }],
  });
  assert.equal(result.outputStyle, 'samples');
  assert.ok(result.outputPoints.filter(([, y]) => y !== null).length > 2);
});

test('time scaling updates the spectrum frequency and rejects a zero scale', () => {
  const stretched = runSignalEngine({
    ast: parseSignalExpression('sin(2 * pi * 3 * t)'), domain: [0, 2], resolution: 256,
    operations: [{ id: 'stretch', type: 'timeScale', enabled: true, params: { factor: 2 } }],
  });
  const peak = stretched.spectrum.slice(1).reduce((best, bin) => bin.magnitude > best.magnitude ? bin : best);
  assert.ok(Math.abs(peak.frequency - 1.5) < 0.1, peak.frequency);

  const collapsed = runSignalEngine({
    ast: parseSignalExpression('t'), domain: [-1, 1], resolution: 64,
    operations: [{ id: 'collapse', type: 'timeScale', enabled: true, params: { factor: 0 } }],
  });
  assert.ok(collapsed.warnings.some((warning) => /zero time scale/i.test(warning)));
});

test('spectrum peaks identify 3 Hz and 7 Hz tones', () => {
  const sampleRate = 64;
  const points = Array.from({ length: 128 }, (_, index) => {
    const t = index / sampleRate;
    return [t, Math.sin(2 * Math.PI * 3 * t) + 0.5 * Math.sin(2 * Math.PI * 7 * t)];
  });
  const spectrum = estimateSpectrum(points, sampleRate);
  const strongest = [...spectrum].sort((a, b) => b.magnitude - a.magnitude).slice(0, 2).map((bin) => bin.frequency).sort((a, b) => a - b);
  assert.deepEqual(strongest, [3, 7]);
});
