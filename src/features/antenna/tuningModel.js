// A small two-parameter "antenna" for the Sweeps & Optimizers chapter.
// x: patch resonance in GHz (what the patch length sets). y: feed reactance slope in Ω (what the probe length sets).
import { createSimplex, dualTunedImpedance, nelderMeadStep, s11Sweep, worstInBand } from './antennaMath.js';

export const TUNING_BAND = [8.5, 10.5];
export const TUNING_BOUNDS = { x: [8.6, 10.4], y: [40, 900] };
export const TUNING_GOAL_DB = -10;
export const TUNING_START = [8.9, 780];
const FIXED = { q: 5, resistance: 80, feedF0: 9.5 };
const SIMPLEX_STEP = [0.22, -130];

const clamp = (value, [min, max]) => Math.min(max, Math.max(min, value));

export function tuningImpedance(frequency, [x, y]) {
  return dualTunedImpedance(frequency, { ...FIXED, f0: x, feedSlope: y });
}

export function tuningCurve(point, options = { start: 7.5, end: 11.5, count: 241 }) {
  return s11Sweep((frequency) => tuningImpedance(frequency, point), options);
}

// Worst S11 inside the band, in dB. Lower is better; the goal is TUNING_GOAL_DB or less.
export function tuningCost(point) {
  const inside = [clamp(point[0], TUNING_BOUNDS.x), clamp(point[1], TUNING_BOUNDS.y)];
  const outside = Math.abs(point[0] - inside[0]) * 20 + Math.abs(point[1] - inside[1]) * 0.05;
  const curve = s11Sweep((frequency) => tuningImpedance(frequency, inside), { start: TUNING_BAND[0], end: TUNING_BAND[1], count: 41 });
  return worstInBand(curve, TUNING_BAND[0], TUNING_BAND[1]) + outside;
}

export function tuningGrid(columns = 36, rows = 24) {
  return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
    const x = TUNING_BOUNDS.x[0] + ((column + 0.5) / columns) * (TUNING_BOUNDS.x[1] - TUNING_BOUNDS.x[0]);
    const y = TUNING_BOUNDS.y[1] - ((row + 0.5) / rows) * (TUNING_BOUNDS.y[1] - TUNING_BOUNDS.y[0]);
    return { x, y, cost: tuningCost([x, y]) };
  }));
}

export function startSimplex(point) {
  const step = [point[0] + SIMPLEX_STEP[0] > TUNING_BOUNDS.x[1] ? -SIMPLEX_STEP[0] : SIMPLEX_STEP[0], point[1] + SIMPLEX_STEP[1] < TUNING_BOUNDS.y[0] ? -SIMPLEX_STEP[1] : SIMPLEX_STEP[1]];
  return createSimplex(point, step, tuningCost);
}

export function advanceSimplex(simplex) {
  return nelderMeadStep(simplex, tuningCost);
}

// Runs the search and keeps every triangle, for drawing.
export function runSimplex(start, steps) {
  let simplex = startSimplex(start);
  const trail = [simplex.map((vertex) => vertex.x)];
  let evaluations = simplex.length;
  for (let index = 0; index < steps; index += 1) {
    const result = advanceSimplex(simplex);
    simplex = result.simplex;
    evaluations += result.evaluations;
    trail.push(simplex.map((vertex) => vertex.x));
  }
  return { simplex, trail, evaluations, best: simplex[0] };
}
