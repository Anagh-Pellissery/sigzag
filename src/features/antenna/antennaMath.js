// Closed-form and circuit-level antenna models used by the Antenna Design labs.
// Lengths are in millimetres and frequencies in gigahertz unless a name says otherwise.

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

export const SPEED_OF_LIGHT = 299792458;
export const FREE_SPACE_IMPEDANCE = 376.730313668;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const toDb = (ratio) => 20 * Math.log10(Math.max(ratio, 1e-9));

export function wavelengthMm(frequencyGHz) {
  return SPEED_OF_LIGHT / (Math.max(frequencyGHz, 1e-6) * 1e9) * 1e3;
}

/* ---------- complex helpers ---------- */

const complex = (re, im = 0) => ({ re, im });
const add = (a, b) => complex(a.re + b.re, a.im + b.im);
const subtract = (a, b) => complex(a.re - b.re, a.im - b.im);
const multiply = (a, b) => complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const divide = (a, b) => {
  const denominator = b.re * b.re + b.im * b.im || 1e-18;
  return complex((a.re * b.re + a.im * b.im) / denominator, (a.im * b.re - a.re * b.im) / denominator);
};
const magnitude = (a) => Math.hypot(a.re, a.im);
const asComplex = (value) => (typeof value === 'number' ? complex(value, 0) : value);

/* ---------- microstrip line (quasi-TEM) ---------- */

export function microstripEffectivePermittivity(width, height, er) {
  const ratio = Math.max(width, 1e-6) / Math.max(height, 1e-6);
  return (er + 1) / 2 + ((er - 1) / 2) / Math.sqrt(1 + 12 / ratio);
}

export function microstripImpedance(width, height, er) {
  const ratio = Math.max(width, 1e-6) / Math.max(height, 1e-6);
  const eeff = microstripEffectivePermittivity(width, height, er);
  if (ratio <= 1) return (60 / Math.sqrt(eeff)) * Math.log(8 / ratio + ratio / 4);
  return (120 * Math.PI) / (Math.sqrt(eeff) * (ratio + 1.393 + 0.667 * Math.log(ratio + 1.444)));
}

export function microstripWidthForImpedance(targetImpedance, height, er) {
  let low = 0.01 * height;
  let high = 60 * height;
  for (let step = 0; step < 60; step += 1) {
    const middle = (low + high) / 2;
    if (microstripImpedance(middle, height, er) > targetImpedance) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function guidedWavelengthMm(frequencyGHz, effectivePermittivity) {
  return wavelengthMm(frequencyGHz) / Math.sqrt(Math.max(effectivePermittivity, 1));
}

/* ---------- reflection, S11 and standing waves ---------- */

export function reflectionCoefficient(load, z0 = 50) {
  const zl = asComplex(load);
  const gamma = divide(subtract(zl, complex(z0)), add(zl, complex(z0)));
  return { ...gamma, magnitude: magnitude(gamma), phaseDeg: Math.atan2(gamma.im, gamma.re) / DEG };
}

export function matchMetrics(gammaMagnitude) {
  const g = clamp(Math.abs(gammaMagnitude), 0, 0.999999);
  return {
    s11Db: toDb(g),
    returnLossDb: -toDb(g),
    vswr: (1 + g) / (1 - g),
    reflectedPowerPercent: g * g * 100,
    deliveredPowerPercent: (1 - g * g) * 100,
    mismatchLossDb: -10 * Math.log10(1 - g * g),
  };
}

export function s11Db(load, z0 = 50) {
  return toDb(reflectionCoefficient(load, z0).magnitude);
}

// |V(d)| along a line, with d measured from the load in guided wavelengths.
export function standingWave(gamma, { wavelengths = 1.5, count = 240 } = {}) {
  return Array.from({ length: count }, (_, index) => {
    const d = (index / (count - 1)) * wavelengths;
    const angle = -2 * TAU * d;
    const re = 1 + gamma.re * Math.cos(angle) - gamma.im * Math.sin(angle);
    const im = gamma.re * Math.sin(angle) + gamma.im * Math.cos(angle);
    return [d, Math.hypot(re, im)];
  });
}

/* ---------- rectangular microstrip patch (transmission-line model) ---------- */

function fringingExtension(width, height, eeff) {
  const ratio = width / height;
  return 0.412 * height * ((eeff + 0.3) * (ratio + 0.264)) / ((eeff - 0.258) * (ratio + 0.8));
}

export function patchDesign({ frequencyGHz, er, height }) {
  const lambda0 = wavelengthMm(frequencyGHz);
  const width = (lambda0 / 2) * Math.sqrt(2 / (er + 1));
  const eeff = microstripEffectivePermittivity(width, height, er);
  const deltaL = fringingExtension(width, height, eeff);
  const effectiveLength = lambda0 / (2 * Math.sqrt(eeff));
  return { width, length: effectiveLength - 2 * deltaL, effectiveLength, deltaL, eeff, lambda0 };
}

export function patchResonantFrequency({ length, width, height, er }) {
  const eeff = microstripEffectivePermittivity(width, height, er);
  const deltaL = fringingExtension(width, height, eeff);
  return SPEED_OF_LIGHT / (2 * (length + 2 * deltaL) * 1e-3 * Math.sqrt(eeff)) / 1e9;
}

export function besselJ0(x) {
  const steps = 96;
  let sum = 0;
  for (let index = 0; index < steps; index += 1) sum += Math.cos(x * Math.sin(((index + 0.5) / steps) * Math.PI));
  return sum / steps;
}

// Resonant input resistance at the radiating edge: Rin = 1 / (2 (G1 + G12)).
export function patchEdgeResistance({ width, length, frequencyGHz }) {
  const k0 = TAU / wavelengthMm(frequencyGHz);
  const steps = 360;
  let self = 0;
  let mutual = 0;
  for (let index = 0; index < steps; index += 1) {
    const theta = ((index + 0.5) / steps) * Math.PI;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);
    const x = (k0 * width) / 2;
    const slot = Math.abs(cosTheta) < 1e-9 ? x : Math.sin(x * cosTheta) / cosTheta;
    const term = slot * slot * sinTheta ** 3;
    self += term;
    mutual += term * besselJ0(k0 * length * sinTheta);
  }
  const scale = (Math.PI / steps) / (120 * Math.PI * Math.PI);
  return 1 / (2 * (self * scale + mutual * scale));
}

export function insetResistance(edgeResistance, inset, length) {
  const depth = clamp(inset, 0, length / 2);
  return edgeResistance * Math.cos((Math.PI * depth) / length) ** 2;
}

export function insetForResistance(edgeResistance, targetResistance, length) {
  if (targetResistance >= edgeResistance) return 0;
  return (length / Math.PI) * Math.acos(Math.sqrt(targetResistance / edgeResistance));
}

// Rule-of-thumb fractional bandwidth (VSWR ≤ 2) of a thin rectangular patch.
export function patchBandwidthEstimate({ er, height, frequencyGHz, width, length }) {
  return 3.77 * ((er - 1) / (er * er)) * (width / length) * (height / wavelengthMm(frequencyGHz));
}

export function qualityFactorFromBandwidth(fractionalBandwidth) {
  return 1 / (Math.SQRT2 * Math.max(fractionalBandwidth, 1e-6));
}

/* ---------- resonance, S11 dips and bandwidth ---------- */

const detuning = (frequency, centre) => frequency / centre - centre / frequency;

// Patch near resonance: a parallel RLC seen at the feed.
export function resonatorImpedance(frequency, { f0, q, resistance }) {
  return divide(complex(resistance), complex(1, q * detuning(frequency, f0)));
}

// Patch plus a series resonance from the feed (an L-probe, a slot, a stacked patch…).
export function dualTunedImpedance(frequency, { f0, q, resistance, feedF0 = f0, feedSlope = 0 }) {
  const patch = resonatorImpedance(frequency, { f0, q, resistance });
  return complex(patch.re, patch.im + feedSlope * detuning(frequency, feedF0));
}

export function s11Sweep(impedanceAt, { start = 7.5, end = 11.5, count = 321, z0 = 50 } = {}) {
  return Array.from({ length: count }, (_, index) => {
    const frequency = start + (index / (count - 1)) * (end - start);
    return [frequency, s11Db(impedanceAt(frequency), z0)];
  });
}

export function bandwidthFromSweep(points, thresholdDb = -10) {
  const bands = [];
  let open = null;
  const crossing = (a, b) => a[0] + ((thresholdDb - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
  points.forEach((point, index) => {
    const below = point[1] <= thresholdDb;
    if (below && open === null) open = index === 0 ? point[0] : crossing(points[index - 1], point);
    if (!below && open !== null) { bands.push([open, crossing(points[index - 1], point)]); open = null; }
  });
  if (open !== null) bands.push([open, points.at(-1)[0]]);

  const dips = [];
  for (let index = 1; index < points.length - 1; index += 1) {
    const value = points[index][1];
    if (value < points[index - 1][1] && value <= points[index + 1][1] && value <= thresholdDb) dips.push({ frequency: points[index][0], db: value });
  }
  const deepest = points.reduce((best, point) => (point[1] < best[1] ? point : best), points[0]);
  const widest = bands.reduce((best, band) => (!best || band[1] - band[0] > best[1] - best[0] ? band : best), null);
  const best = widest && {
    low: widest[0],
    high: widest[1],
    width: widest[1] - widest[0],
    centre: (widest[0] + widest[1]) / 2,
    fractional: (2 * (widest[1] - widest[0])) / (widest[0] + widest[1]),
  };
  return { bands, best, dips, minDb: deepest[1], minFrequency: deepest[0] };
}

export function worstInBand(points, low, high) {
  const inside = points.filter(([frequency]) => frequency >= low && frequency <= high);
  return inside.length ? Math.max(...inside.map(([, value]) => value)) : 0;
}

/* ---------- cavity modes TMmn (m along the length L, n along the width W) ---------- */

export function patchModeFrequency({ m, n, length, width, height, er }) {
  if (m === 0 && n === 0) return 0;
  const eeffLength = microstripEffectivePermittivity(width, height, er);
  const eeffWidth = microstripEffectivePermittivity(length, height, er);
  const effectiveLength = length + 2 * fringingExtension(width, height, eeffLength);
  const effectiveWidth = width + 2 * fringingExtension(length, height, eeffWidth);
  const eeff = (eeffLength + eeffWidth) / 2;
  return (SPEED_OF_LIGHT / (2 * Math.sqrt(eeff))) * Math.hypot(m / (effectiveLength * 1e-3), n / (effectiveWidth * 1e-3)) / 1e9;
}

// u runs 0→1 along L, v runs 0→1 along W. Returns the vertical field Ez (−1…1).
export function modeField(m, n, u, v) {
  return Math.cos(m * Math.PI * u) * Math.cos(n * Math.PI * v);
}

// Surface current on the patch follows the in-plane gradient of Ez.
export function modeCurrent(m, n, u, v, length = 1, width = 1) {
  return [
    (m / length) * Math.sin(m * Math.PI * u) * Math.cos(n * Math.PI * v),
    (n / width) * Math.cos(m * Math.PI * u) * Math.sin(n * Math.PI * v),
  ];
}

// 0 = a feed (or pin) at this point does not see the mode; 1 = it sits on a field maximum.
export function modeCoupling(m, n, u, v) {
  return modeField(m, n, u, v) ** 2;
}

/* ---------- quarter-wave transformers ---------- */

export function quarterWaveImpedance(z0, load) {
  return Math.sqrt(z0 * load);
}

export function binomialTwoSection(z0, load) {
  const ratio = load / z0;
  return [z0 * ratio ** 0.25, z0 * ratio ** 0.75];
}

function throughLine(load, lineImpedance, electricalLength) {
  const cos = Math.cos(electricalLength);
  const sin = Math.sin(electricalLength);
  const zc = complex(lineImpedance);
  const numerator = add(multiply(load, complex(cos)), multiply(zc, complex(0, sin)));
  const denominator = add(complex(lineImpedance * cos), multiply(load, complex(0, sin)));
  return multiply(zc, divide(numerator, denominator));
}

// sections are listed from the source side to the load side.
export function transformerInputImpedance(frequency, { load, sections, f0, lengthScale = 1 }) {
  const electricalLength = (Math.PI / 2) * (frequency / f0) * lengthScale;
  return [...sections].reverse().reduce((seen, impedance) => throughLine(seen, impedance, electricalLength), asComplex(load));
}

/* ---------- radiation patterns ---------- */

export function dipoleField(theta, lengthWavelengths) {
  const sinTheta = Math.sin(theta);
  if (Math.abs(sinTheta) < 1e-6) return 0;
  const half = Math.PI * lengthWavelengths;
  return (Math.cos(half * Math.cos(theta)) - Math.cos(half)) / sinTheta;
}

const sinc = (x) => (Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x);

// Patch on an infinite grounded dielectric slab: electric-current (cavity) model.
// The patch current J_x = cos(πx/L) over an L × W rectangle radiates through the substrate;
// F1/F2 are the grounded-slab factors for a horizontal current (Bahl & Bhartia; Jackson & Alexopoulos).
// Both fall to zero at grazing, giving the familiar broadside "apple" lobe and no power below the ground.
function patchSlabFactors(theta, er, heightWavelengths) {
  const cosTheta = Math.cos(theta);
  const sinTheta = Math.sin(theta);
  const n = Math.sqrt(Math.max(er - sinTheta * sinTheta, 1e-12));
  const kh = 2 * Math.PI * heightWavelengths * n;
  const cot = Math.cos(kh) / Math.sin(kh);
  const f1 = (4 * cosTheta * cosTheta * n * n) / (n * n + (er * cosTheta * cot) ** 2);
  const f2 = (4 * cosTheta * cosTheta) / (cosTheta * cosTheta + (n * cot) ** 2);
  return { f1, f2 }; // squared magnitudes |F1|², |F2|²
}

export function patchIntensity(theta, phi, { lengthWavelengths = 0.29, widthWavelengths = 0.4, er = 3.5, heightWavelengths = 0.0475 } = {}) {
  if (theta >= Math.PI / 2) return 0;
  const sinTheta = Math.sin(theta);
  const kx = 2 * Math.PI * sinTheta * Math.cos(phi);
  const ky = 2 * Math.PI * sinTheta * Math.sin(phi);
  // Fourier transform of the cosine current along the length (normalised to 1 at broadside).
  const u = (kx * lengthWavelengths) / Math.PI;
  const denominator = 1 - u * u;
  const along = Math.abs(denominator) < 1e-6 ? Math.PI / 4 : Math.cos((kx * lengthWavelengths) / 2) / denominator;
  const across = sinc((ky * widthWavelengths) / 2);
  const { f1, f2 } = patchSlabFactors(theta, er, heightWavelengths);
  const shape = (along * across) ** 2;
  return shape * (Math.cos(phi) ** 2 * f1 + Math.sin(phi) ** 2 * f2);
}

// Radiated power density (not normalised). z is the dipole axis, or the patch broadside direction.
export function radiationIntensity(type, theta, phi, params = {}) {
  if (type === 'isotropic') return 1;
  if (type === 'dipole') return dipoleField(theta, params.lengthWavelengths ?? 0.5) ** 2;
  return patchIntensity(theta, phi, params);
}

export function directivity(type, params = {}) {
  const thetaSteps = 90;
  const phiSteps = type === 'patch' ? 72 : 1;
  let total = 0;
  let peak = 0;
  for (let i = 0; i < thetaSteps; i += 1) {
    const theta = ((i + 0.5) / thetaSteps) * Math.PI;
    for (let j = 0; j < phiSteps; j += 1) {
      const phi = ((j + 0.5) / phiSteps) * TAU;
      const value = radiationIntensity(type, theta, phi, params);
      peak = Math.max(peak, value);
      total += value * Math.sin(theta) * (Math.PI / thetaSteps) * (TAU / phiSteps);
    }
  }
  if (type === 'patch') peak = Math.max(peak, radiationIntensity(type, 0, 0, params));
  const linear = total > 0 ? (4 * Math.PI * peak) / total : 1;
  return { linear, dbi: 10 * Math.log10(linear) };
}

// A 360° cut. Returns [angleDeg, relativePower] with the peak normalised to 1.
export function patternCut(type, plane, params = {}, count = 361) {
  const raw = Array.from({ length: count }, (_, index) => {
    const angle = (index / (count - 1)) * TAU;
    const folded = angle <= Math.PI ? angle : TAU - angle;
    const back = angle > Math.PI;
    let value;
    if (type === 'dipole' && plane === 'H') value = radiationIntensity(type, Math.PI / 2, angle, params);
    else if (plane === 'H') value = radiationIntensity(type, folded, back ? 1.5 * Math.PI : Math.PI / 2, params);
    else value = radiationIntensity(type, folded, back ? Math.PI : 0, params);
    return [angle / DEG, value];
  });
  const peak = Math.max(...raw.map(([, value]) => value), 1e-12);
  return raw.map(([angle, value]) => [angle, value / peak]);
}

/* ---------- arrays ---------- */

// Uniform linear array. theta is measured from broadside (radians).
export function arrayFactor(theta, { elements, spacingWavelengths, steerRad = 0 }) {
  const count = Math.max(1, Math.round(elements));
  const psi = TAU * spacingWavelengths * (Math.sin(theta) - Math.sin(steerRad));
  const denominator = count * Math.sin(psi / 2);
  if (Math.abs(denominator) < 1e-9) return 1;
  return Math.abs(Math.sin((count * psi) / 2) / denominator);
}

export function arrayPattern({ elements, spacingWavelengths, steerRad = 0, elementPattern = true, count = 361 }) {
  const raw = Array.from({ length: count }, (_, index) => {
    const angle = -90 + (index / (count - 1)) * 180;
    const theta = angle * DEG;
    const element = elementPattern ? Math.max(0, Math.cos(theta)) : 1;
    return [angle, (arrayFactor(theta, { elements, spacingWavelengths, steerRad }) * element) ** 2];
  });
  const peak = Math.max(...raw.map(([, value]) => value), 1e-12);
  return raw.map(([angle, value]) => [angle, value / peak]);
}

export function gratingLobeSpacingLimit(steerRad = 0) {
  return 1 / (1 + Math.abs(Math.sin(steerRad)));
}

// Works on [angleDeg, relativePower] samples that do not wrap around.
export function patternMetrics(samples) {
  let peakIndex = 0;
  samples.forEach(([, value], index) => { if (value > samples[peakIndex][1]) peakIndex = index; });
  const peak = samples[peakIndex][1];
  const half = peak / 2;
  const edge = (direction) => {
    for (let index = peakIndex; index + direction >= 0 && index + direction < samples.length; index += direction) {
      const here = samples[index];
      const next = samples[index + direction];
      if (next[1] <= half) return here[0] + ((half - here[1]) / (next[1] - here[1])) * (next[0] - here[0]);
    }
    return samples[direction > 0 ? samples.length - 1 : 0][0];
  };
  const firstNull = (direction) => {
    let index = peakIndex;
    while (index + direction >= 0 && index + direction < samples.length && samples[index + direction][1] < samples[index][1]) index += direction;
    return index;
  };
  const left = firstNull(-1);
  const right = firstNull(1);
  let sideLobe = 0;
  samples.forEach(([, value], index) => { if ((index < left || index > right) && value > sideLobe) sideLobe = value; });
  return {
    peakAngle: samples[peakIndex][0],
    halfPowerBeamwidth: edge(1) - edge(-1),
    sideLobeDb: sideLobe > 0 ? 10 * Math.log10(sideLobe / peak) : -Infinity,
    hasSideLobe: sideLobe > 1e-6 * peak,
  };
}

// Half-power beamwidth of the main lobe on a closed 360° cut (uniform samples, last point repeats the first).
export function circularBeamwidth(samples) {
  const body = samples.slice(0, -1);
  const step = 360 / body.length;
  const peakIndex = body.reduce((best, sample, index) => (sample[1] > body[best][1] ? index : best), 0);
  const half = body[peakIndex][1] / 2;
  const reach = (direction) => {
    for (let offset = 0; offset < body.length; offset += 1) {
      const here = body[(peakIndex + direction * offset + body.length * 2) % body.length][1];
      const next = body[(peakIndex + direction * (offset + 1) + body.length * 2) % body.length][1];
      if (next <= half) return (offset + (here - half) / (here - next)) * step;
    }
    return 180;
  };
  return Math.min(360, reach(1) + reach(-1));
}

/* ---------- polarization ---------- */

// Ex = ax·cos(ωt), Ey = ay·cos(ωt + phase); the wave travels towards the viewer (+z).
export function polarizationState({ ax, ay, phaseDeg }) {
  const delta = phaseDeg * DEG;
  const sum = ax * ax + ay * ay;
  const root = Math.sqrt(Math.max(0, ax ** 4 + ay ** 4 + 2 * ax * ax * ay * ay * Math.cos(2 * delta)));
  const major = Math.sqrt((sum + root) / 2);
  const minor = Math.sqrt(Math.max(0, (sum - root) / 2));
  const axialRatio = minor < 1e-9 ? Infinity : major / minor;
  const axialRatioDb = Number.isFinite(axialRatio) ? 20 * Math.log10(axialRatio) : Infinity;
  const tiltDeg = (0.5 * Math.atan2(2 * ax * ay * Math.cos(delta), ax * ax - ay * ay)) / DEG;
  const rotation = ax * ay * Math.sin(delta);
  const sense = Math.abs(rotation) < 1e-9 ? 'none' : rotation > 0 ? 'left' : 'right';
  const type = axialRatioDb > 40 ? 'linear' : axialRatioDb < 3 ? 'circular' : 'elliptical';
  const crossPolDb = ax <= 0 ? Infinity : ay <= 0 ? -Infinity : 20 * Math.log10(ay / ax);
  return { major, minor, axialRatio, axialRatioDb, tiltDeg, sense, type, crossPolDb };
}

// Fraction of power accepted by a linearly polarized receive antenna tilted by receiveDeg.
export function polarizationLossFactor({ ax, ay, phaseDeg }, receiveDeg) {
  const psi = receiveDeg * DEG;
  const total = ax * ax + ay * ay;
  if (total <= 0) return 0;
  const accepted = (ax * Math.cos(psi)) ** 2 + (ay * Math.sin(psi)) ** 2 + 2 * ax * ay * Math.cos(psi) * Math.sin(psi) * Math.cos(phaseDeg * DEG);
  return clamp(accepted / total, 0, 1);
}

export function polarizationEllipse({ ax, ay, phaseDeg }, count = 120) {
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = (index / count) * TAU;
    return [ax * Math.cos(angle), ay * Math.cos(angle + phaseDeg * DEG)];
  });
}

/* ---------- Nelder–Mead simplex search ---------- */

const byValue = (a, b) => a.value - b.value;

export function createSimplex(start, step, evaluate) {
  const vertices = [start, ...start.map((_, axis) => start.map((value, index) => value + (index === axis ? step[axis] : 0)))];
  return vertices.map((x) => ({ x, value: evaluate(x) })).sort(byValue);
}

export function nelderMeadStep(simplex, evaluate) {
  const ordered = [...simplex].sort(byValue);
  const worst = ordered.at(-1);
  const secondWorst = ordered.at(-2);
  const best = ordered[0];
  const rest = ordered.slice(0, -1);
  const centroid = rest[0].x.map((_, axis) => rest.reduce((sum, vertex) => sum + vertex.x[axis], 0) / rest.length);
  const along = (factor) => centroid.map((value, axis) => value + factor * (value - worst.x[axis]));
  const vertex = (x) => ({ x, value: evaluate(x) });
  const finish = (replacement, action, evaluations) => ({ simplex: [...rest, replacement].sort(byValue), action, evaluations });

  const reflected = vertex(along(1));
  if (reflected.value < best.value) {
    const expanded = vertex(along(2));
    return expanded.value < reflected.value ? finish(expanded, 'expand', 2) : finish(reflected, 'reflect', 2);
  }
  if (reflected.value < secondWorst.value) return finish(reflected, 'reflect', 1);
  const contracted = reflected.value < worst.value ? vertex(along(0.5)) : vertex(along(-0.5));
  if (contracted.value < Math.min(reflected.value, worst.value)) return finish(contracted, 'contract', 2);
  const shrunk = ordered.map((item, index) => (index === 0 ? item : vertex(item.x.map((value, axis) => best.x[axis] + 0.5 * (value - best.x[axis])))));
  return { simplex: shrunk.sort(byValue), action: 'shrink', evaluations: 2 + ordered.length - 1 };
}

/* ---------- drawing helper ---------- */

// Turns [angleDeg, relativePower] samples into an SVG path. 0° points up, angles grow clockwise.
export function polarPath(samples, { cx, cy, radius, scale = 'db', floorDb = -30, offsetDeg = 0, close = false }) {
  const commands = samples.map(([angle, power], index) => {
    const level = scale === 'db'
      ? clamp((10 * Math.log10(Math.max(power, 1e-12)) - floorDb) / -floorDb, 0, 1)
      : Math.sqrt(clamp(power, 0, 1));
    const rad = (angle + offsetDeg) * DEG;
    const x = cx + radius * level * Math.sin(rad);
    const y = cy - radius * level * Math.cos(rad);
    return `${index ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return commands.join(' ') + (close ? ' Z' : '');
}
