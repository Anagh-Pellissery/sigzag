import test from 'node:test';
import assert from 'node:assert/strict';

import {
  arrayFactor, arrayPattern, bandwidthFromSweep, besselJ0, binomialTwoSection, circularBeamwidth, createSimplex, directivity, dualTunedImpedance,
  gratingLobeSpacingLimit, insetForResistance, insetResistance, matchMetrics, microstripImpedance, microstripWidthForImpedance,
  modeCoupling, modeCurrent, modeField, nelderMeadStep, patchDesign, patchEdgeResistance, patchModeFrequency, patchResonantFrequency,
  patternCut, patternMetrics, polarizationLossFactor, polarizationState, quarterWaveImpedance, reflectionCoefficient, s11Sweep,
  standingWave, transformerInputImpedance, wavelengthMm, worstInBand,
} from './antennaMath.js';
import { TUNING_GOAL_DB, TUNING_START, runSimplex, tuningCost } from './tuningModel.js';

const near = (actual, expected, tolerance, message) => assert.ok(Math.abs(actual - expected) <= tolerance, `${message ?? ''} expected ${expected} ± ${tolerance}, got ${actual}`);

test('free-space wavelength matches c / f', () => {
  near(wavelengthMm(10), 29.979, 0.01);
  near(21 / wavelengthMm(10.5), 0.7355, 0.001, 'the 21 mm spacing at 10.5 GHz');
});

test('microstrip impedance reproduces the textbook 50 Ω line on FR-4', () => {
  near(microstripImpedance(3.06, 1.6, 4.4), 50, 0.6);
  assert.ok(microstripImpedance(1, 1.5, 3.5) > microstripImpedance(4, 1.5, 3.5), 'a wider strip has a lower impedance');
});

test('width synthesis inverts the impedance formula and scales with substrate height', () => {
  const width = microstripWidthForImpedance(50, 1.5, 3.5);
  near(microstripImpedance(width, 1.5, 3.5), 50, 0.01);
  assert.ok(microstripWidthForImpedance(50, 0.35, 3.5) < width / 3, 'a thinner substrate needs a much narrower 50 Ω strip');
});

test('reflection, VSWR and return loss agree for a 2:1 mismatch', () => {
  const gamma = reflectionCoefficient(100, 50);
  near(gamma.magnitude, 1 / 3, 1e-9);
  const metrics = matchMetrics(gamma.magnitude);
  near(metrics.vswr, 2, 1e-9);
  near(metrics.returnLossDb, 9.542, 0.001);
  near(metrics.reflectedPowerPercent, 11.11, 0.01);
  near(matchMetrics(10 ** (-10 / 20)).reflectedPowerPercent, 10, 1e-6, '−10 dB reflects 10% of the power');
});

test('standing wave is flat when matched and swings between 1 ± |Γ| otherwise', () => {
  assert.ok(standingWave({ re: 0, im: 0 }).every(([, value]) => Math.abs(value - 1) < 1e-12));
  const values = standingWave({ re: 0.5, im: 0 }).map(([, value]) => value);
  near(Math.max(...values), 1.5, 1e-3);
  near(Math.min(...values), 0.5, 1e-3);
});

test('patch design for 9.5 GHz on εr 3.5, 1.5 mm resonates where it was designed', () => {
  const design = patchDesign({ frequencyGHz: 9.5, er: 3.5, height: 1.5 });
  near(design.width, 10.52, 0.02);
  near(design.length, 7.71, 0.02);
  near(patchResonantFrequency({ length: design.length, width: design.width, height: 1.5, er: 3.5 }), 9.5, 1e-6);
  assert.ok(patchDesign({ frequencyGHz: 9.5, er: 7, height: 1.5 }).length < design.length, 'higher permittivity shrinks the patch');
});

test('inset feed moves the patch resistance from the edge value down to 50 Ω', () => {
  const design = patchDesign({ frequencyGHz: 9.5, er: 3.5, height: 1.5 });
  const edge = patchEdgeResistance({ width: design.width, length: design.length, frequencyGHz: 9.5 });
  assert.ok(edge > 150 && edge < 450, `edge resistance ${edge}`);
  const inset = insetForResistance(edge, 50, design.length);
  near(insetResistance(edge, inset, design.length), 50, 1e-6);
  near(insetResistance(edge, design.length / 2, design.length), 0, 1e-9);
  near(besselJ0(2.404826), 0, 1e-4);
});

test('a matched resonator has one dip and BW ≈ 1 / (1.5·Q) at −10 dB', () => {
  const q = 14;
  const sweep = s11Sweep((f) => dualTunedImpedance(f, { f0: 9.5, q, resistance: 50 }), { start: 7.5, end: 11.5, count: 801 });
  const result = bandwidthFromSweep(sweep);
  assert.equal(result.bands.length, 1);
  assert.equal(result.dips.length, 1);
  near(result.best.fractional, (2 / 3) / q, 0.002);
  near(result.minFrequency, 9.5, 0.01);
});

test('a second resonance splits the dip in two and widens the band', () => {
  const single = bandwidthFromSweep(s11Sweep((f) => dualTunedImpedance(f, { f0: 9.5, q: 7.8, resistance: 50 })));
  const dual = bandwidthFromSweep(s11Sweep((f) => dualTunedImpedance(f, { f0: 9.5, q: 7.8, resistance: 95, feedSlope: 200 })));
  assert.equal(dual.dips.length, 2);
  assert.equal(dual.bands.length, 1);
  assert.ok(dual.best.fractional > 1.8 * single.best.fractional);
  const split = bandwidthFromSweep(s11Sweep((f) => dualTunedImpedance(f, { f0: 9.5, q: 10, resistance: 120, feedSlope: 620 })));
  assert.equal(split.bands.length, 2, 'over-coupled resonances leave a hump above −10 dB');
  assert.ok(worstInBand([[8, -30], [9, -5], [10, -20]], 8.5, 10.5) === -5);
});

test('cavity modes: TM10 is wanted, TM02 arrives in band when W ≈ 2L', () => {
  const patch = { length: 7.26, width: 14.7, height: 1.5, er: 3.5 };
  const f10 = patchModeFrequency({ m: 1, n: 0, ...patch });
  const f02 = patchModeFrequency({ m: 0, n: 2, ...patch });
  assert.ok(f10 > 9 && f10 < 10.5, `TM10 at ${f10}`);
  assert.ok(Math.abs(f02 - f10) < 1.2, `TM02 at ${f02} sits next to TM10`);
  assert.ok(patchModeFrequency({ m: 0, n: 2, ...patch, width: 10 }) > 13, 'a narrower patch pushes TM02 away');
  near(patchModeFrequency({ m: 2, n: 0, ...patch }) / f10, 2, 0.01);
});

test('a centre-line feed excites even modes only, and a centre pin sits on the TM10 null', () => {
  near(modeCoupling(1, 0, 0, 0.5), 1, 1e-12, 'TM10 at the feed');
  near(modeCoupling(0, 1, 0, 0.5), 0, 1e-12, 'TM01 at the feed');
  near(modeCoupling(0, 2, 0, 0.5), 1, 1e-12, 'TM02 at the feed');
  near(modeCoupling(1, 0, 0.5, 0.5), 0, 1e-12, 'TM10 at the pin');
  near(modeCoupling(0, 2, 0.5, 0.5), 1, 1e-12, 'TM02 at the pin');
  near(modeField(0, 2, 0.3, 0.25), 0, 1e-12, 'TM02 null at W/4');
  const [jx, jy] = modeCurrent(0, 2, 0.5, 0.25);
  near(jx, 0, 1e-12);
  assert.ok(Math.abs(jy) > 1.9, 'TM02 current flows across the width');
});

test('quarter-wave transformers match exactly at the design frequency', () => {
  near(quarterWaveImpedance(50, 25), 35.355, 0.001);
  const single = transformerInputImpedance(9.5, { load: 100, sections: [quarterWaveImpedance(50, 100)], f0: 9.5 });
  near(single.re, 50, 1e-6);
  near(single.im, 0, 1e-6);
  const sections = binomialTwoSection(50, 100);
  const double = transformerInputImpedance(9.5, { load: 100, sections, f0: 9.5 });
  near(double.re, 50, 1e-6);
  const width = (count) => bandwidthFromSweep(s11Sweep((f) => transformerInputImpedance(f, { load: 100, sections: count === 1 ? [quarterWaveImpedance(50, 100)] : sections, f0: 9.5 }), { start: 5, end: 14, count: 361 }), -20).best.width;
  assert.ok(width(2) > 1.5 * width(1), 'two sections hold the match over a wider band');
});

test('dipole and patch directivities match textbook values', () => {
  near(directivity('dipole', { lengthWavelengths: 0.5 }).dbi, 2.15, 0.02);
  near(directivity('dipole', { lengthWavelengths: 0.02 }).linear, 1.5, 0.01);
  near(directivity('isotropic').dbi, 0, 0.001);
  const patch = directivity('patch', { lengthWavelengths: 0.29, widthWavelengths: 0.33 }).dbi;
  assert.ok(patch > 5.5 && patch < 8, `patch directivity ${patch}`);
  const reference = { lengthWavelengths: 0.244, widthWavelengths: 0.333, er: 3.5, heightWavelengths: 0.0475 };
  const eCut = patternCut('patch', 'E', reference);
  const hCut = patternCut('patch', 'H', reference);
  near(eCut[0][1], 1, 1e-9, 'patch peak at broadside');
  assert.ok(eCut[89][1] < 0.01 && hCut[89][1] < 0.01, 'patch fields vanish along the ground plane');
  assert.ok(eCut.slice(91, 270).every(([, value]) => value === 0), 'no radiation below an infinite ground plane');
  assert.ok(circularBeamwidth(eCut) > circularBeamwidth(hCut), 'E-plane beam is broader than the H-plane beam');
  const cut = patternCut('dipole', 'E', { lengthWavelengths: 0.5 });
  near(cut[90][1], 1, 1e-9, 'peak broadside to the wire');
  near(cut[0][1], 0, 1e-9, 'null along the wire');
  near(circularBeamwidth(cut), 78, 0.5, 'half-wave dipole beamwidth');
  near(circularBeamwidth(patternCut('dipole', 'E', { lengthWavelengths: 0.02 })), 90, 0.5, 'short dipole beamwidth');
  assert.ok(patternCut('dipole', 'H', { lengthWavelengths: 0.5 }).every(([, value]) => Math.abs(value - 1) < 1e-9), 'omnidirectional in the H-plane');
});

test('array factor: beamwidth, −13 dB side lobes, steering and grating lobes', () => {
  near(arrayFactor(0, { elements: 8, spacingWavelengths: 0.5 }), 1, 1e-12);
  const metrics = patternMetrics(arrayPattern({ elements: 8, spacingWavelengths: 0.5, elementPattern: false }));
  near(metrics.halfPowerBeamwidth, 12.8, 0.2);
  near(metrics.sideLobeDb, -12.8, 0.2);
  const steered = patternMetrics(arrayPattern({ elements: 8, spacingWavelengths: 0.5, steerRad: (30 * Math.PI) / 180, elementPattern: false }));
  near(steered.peakAngle, 30, 0.6);
  near(gratingLobeSpacingLimit(0), 1, 1e-12);
  near(gratingLobeSpacingLimit(Math.PI / 6), 2 / 3, 1e-12);
  near(arrayFactor(Math.PI / 2, { elements: 4, spacingWavelengths: 1 }), 1, 1e-9, 'full grating lobe at one wavelength spacing');
});

test('polarization state: linear, circular handedness and loss', () => {
  const linear = polarizationState({ ax: 1, ay: 0, phaseDeg: 0 });
  assert.equal(linear.type, 'linear');
  assert.equal(linear.crossPolDb, -Infinity);
  const rhcp = polarizationState({ ax: 1, ay: 1, phaseDeg: -90 });
  assert.equal(rhcp.type, 'circular');
  assert.equal(rhcp.sense, 'right');
  near(rhcp.axialRatioDb, 0, 1e-9);
  assert.equal(polarizationState({ ax: 1, ay: 1, phaseDeg: 90 }).sense, 'left');
  near(polarizationState({ ax: 1, ay: 0.1, phaseDeg: 0 }).crossPolDb, -20, 1e-9);
  near(polarizationLossFactor({ ax: 1, ay: 0, phaseDeg: 0 }, 90), 0, 1e-12, 'crossed linear antennas');
  near(polarizationLossFactor({ ax: 1, ay: 0, phaseDeg: 0 }, 45), 0.5, 1e-12);
  near(polarizationLossFactor({ ax: 1, ay: 1, phaseDeg: -90 }, 37), 0.5, 1e-12, 'circular into linear loses 3 dB at any tilt');
});

test('Nelder–Mead finds the minimum of a simple bowl', () => {
  const bowl = ([x, y]) => (x - 1) ** 2 + 3 * (y + 0.5) ** 2;
  let simplex = createSimplex([4, 4], [1, 1], bowl);
  for (let index = 0; index < 60; index += 1) simplex = nelderMeadStep(simplex, bowl).simplex;
  near(simplex[0].x[0], 1, 1e-3);
  near(simplex[0].x[1], -0.5, 1e-3);
});

test('the tuning landscape starts off-goal and the optimizer reaches the goal', () => {
  assert.ok(tuningCost(TUNING_START) > TUNING_GOAL_DB + 5, 'the starting design is clearly bad');
  const run = runSimplex(TUNING_START, 20);
  assert.ok(run.best.value <= TUNING_GOAL_DB, `optimizer reached ${run.best.value}`);
  assert.equal(run.trail.length, 21);
  assert.ok(run.evaluations < 60);
});
