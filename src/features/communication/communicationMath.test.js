import test from 'node:test';
import assert from 'node:assert/strict';

import {
  amEnvelopeState,
  amDetectedEnvelope,
  amSignal,
  angleSignal,
  aliasedFrequency,
  carsonBandwidth,
  estimatedQuantizationSnr,
  quantize,
  qamSignal,
  sampleWave,
  samplingState,
  sidebandProfile,
  toSvgPath,
} from './communicationMath.js';

test('amSignal preserves the carrier when modulation index is zero', () => {
  assert.equal(amSignal(0, { messageFrequency: 1, carrierFrequency: 8, modulationIndex: 0 }), 1);
});

test('amSignal reaches twice the carrier amplitude at full modulation', () => {
  assert.equal(amSignal(0, { messageFrequency: 1, carrierFrequency: 8, modulationIndex: 1 }), 2);
});

test('amSignal exposes an inverted envelope during over-modulation', () => {
  const value = amSignal(0, { messageFrequency: 1, carrierFrequency: 8, modulationIndex: 1.4 });
  assert.ok(Math.abs(value - 2.4) < 1e-12);
  assert.equal(amEnvelopeState(1.4).id, 'over');
});

test('amEnvelopeState distinguishes under, full, and over modulation', () => {
  assert.equal(amEnvelopeState(0.6).id, 'under');
  assert.equal(amEnvelopeState(1).id, 'full');
  assert.equal(amEnvelopeState(1.01).id, 'over');
});

test('amDetectedEnvelope folds a negative over-modulated envelope upward', () => {
  const detected = amDetectedEnvelope(0.5, { messageFrequency: 1, modulationIndex: 1.4 });
  assert.ok(Math.abs(detected - 0.4) < 1e-12);
});

test('samplingState distinguishes aliasing, Nyquist edge, and safe sampling', () => {
  assert.equal(samplingState(4, 7.9).id, 'aliasing');
  assert.deepEqual(samplingState(4, 8), { id: 'edge', label: 'Nyquist edge', tone: 'warning', phaseSensitive: true });
  assert.equal(samplingState(4, 12).id, 'safe');
});

test('quantize remains finite at low and high supported bit depths', () => {
  assert.equal(quantize(0.4, 2), 1 / 3);
  assert.equal(quantize(-1, 8), -1);
  assert.equal(quantize(1, 8), 1);
});

test('estimatedQuantizationSnr uses the ideal PCM approximation', () => {
  assert.equal(estimatedQuantizationSnr(4), 25.84);
});

test('sampleWave includes both ends of the requested domain', () => {
  const points = sampleWave((x) => x * 2, { start: 0, end: 1, count: 3 });
  assert.deepEqual(points, [[0, 0], [0.5, 1], [1, 2]]);
});

test('angleSignal differentiates FM and PM phase behavior', () => {
  const fm = angleSignal(0.25, { mode: 'fm', messageFrequency: 1, carrierFrequency: 1, modulationIndex: 1 });
  const pm = angleSignal(0.25, { mode: 'pm', messageFrequency: 1, carrierFrequency: 1, modulationIndex: 1 });
  assert.ok(Math.abs(fm - -0.8414709848078965) < 1e-12);
  assert.ok(Math.abs(pm) < 1e-12);
});

test('toSvgPath maps data ranges into SVG coordinates', () => {
  const path = toSvgPath([[0, 0], [1, 1]], 100, 50, { x: [0, 1], y: [-1, 1] });
  assert.equal(path, 'M 0 25 L 100 0');
});

test('toSvgPath renders non-finite samples as visible gaps', () => {
  const path = toSvgPath([[0, 0], [0.5, null], [1, 1]], 100, 50, { x: [0, 1], y: [-1, 1] });
  assert.equal(path, 'M 0 25 M 100 0');
  assert.doesNotMatch(path, /NaN/);
});

test('sidebandProfile exposes the correct occupied frequencies and bandwidth', () => {
  assert.deepEqual(sidebandProfile('am', 10, 2), {
    frequencies: [8, 10, 12],
    amplitudes: [0.5, 1, 0.5],
    bandwidth: 4,
    carrierVisible: true,
  });
  assert.deepEqual(sidebandProfile('dsb', 10, 2).frequencies, [8, 12]);
  assert.deepEqual(sidebandProfile('ssb', 10, 2).frequencies, [12]);
  assert.equal(sidebandProfile('vsb', 10, 2).bandwidth, 2.5);
  assert.deepEqual(sidebandProfile('qam', 10, 2).amplitudes, [0.75, 0.75]);
});

test('qamSignal keeps both message channels inside the advertised message bandwidth', () => {
  const value = qamSignal(0.125, { messageFrequency: 2, carrierFrequency: 10 });
  assert.ok(Math.abs(value - 1) < 1e-12);
  assert.equal(sidebandProfile('qam', 10, 2).bandwidth, 4);
});

test('carsonBandwidth includes peak deviation and message bandwidth', () => {
  assert.equal(carsonBandwidth(5, 2), 14);
  assert.equal(carsonBandwidth(0, 2), 4);
});

test('aliasedFrequency folds frequencies into the first Nyquist zone', () => {
  assert.equal(aliasedFrequency(7, 10), 3);
  assert.equal(aliasedFrequency(4, 12), 4);
  assert.equal(aliasedFrequency(6, 6), 0);
});
