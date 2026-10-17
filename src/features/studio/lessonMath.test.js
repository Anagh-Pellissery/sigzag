import test from 'node:test';
import assert from 'node:assert/strict';

import { lessonSignalSamples } from './lessonMath.js';

test('stable decay visibly loses amplitude over time', () => {
  const samples = lessonSignalSamples({ kind: 'decay' }, 201);
  const earlyPeak = Math.max(...samples.slice(0, 50).map(([, y]) => Math.abs(y)));
  const latePeak = Math.max(...samples.slice(-50).map(([, y]) => Math.abs(y)));
  assert.ok(latePeak < earlyPeak * 0.35);
});

test('AM samples follow their envelope and over-modulation crosses zero', () => {
  const clean = lessonSignalSamples({ kind: 'am', carrier: 8, message: 1, index: 0.7 }, 401);
  const over = lessonSignalSamples({ kind: 'am', carrier: 8, message: 1, index: 1.3 }, 401);
  assert.ok(Math.max(...clean.map(([, y]) => Math.abs(y))) > 1.6);
  assert.ok(over.some(([, , envelope]) => envelope < 0));
});

test('finite Fourier reconstruction shows Gibbs overshoot instead of an ideal square', () => {
  const samples = lessonSignalSamples({ kind: 'fourierSum', harmonics: 9 }, 2001);
  const peak = Math.max(...samples.map(([, y]) => y));
  assert.ok(peak > 1.05 && peak < 1.3, peak);
  assert.ok(samples.some(([, y]) => Math.abs(y) < 0.2));
});
