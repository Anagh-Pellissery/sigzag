import React, { useMemo, useReducer } from 'react';
import { LabFrame, RangeControl, StatusPill } from '../communication/LabControls';
import { ActionRow, AntennaPlot, MetricRow } from './AntennaViews';
import { TUNING_BAND, TUNING_BOUNDS, TUNING_GOAL_DB, TUNING_START, advanceSimplex, startSimplex, tuningCost, tuningCurve, tuningGrid } from './tuningModel';

const GRID = tuningGrid();
const MAP = { x: 60, y: 18, width: 540, height: 230 };

const toMap = ([x, y]) => [
  MAP.x + ((x - TUNING_BOUNDS.x[0]) / (TUNING_BOUNDS.x[1] - TUNING_BOUNDS.x[0])) * MAP.width,
  MAP.y + ((TUNING_BOUNDS.y[1] - y) / (TUNING_BOUNDS.y[1] - TUNING_BOUNDS.y[0])) * MAP.height,
];
const inBounds = ([x, y]) => [Math.min(TUNING_BOUNDS.x[1], Math.max(TUNING_BOUNDS.x[0], x)), Math.min(TUNING_BOUNDS.y[1], Math.max(TUNING_BOUNDS.y[0], y))];

// Heat map of the worst in-band S11 over both parameters. Green cells meet the goal.
export function GoalMap({ point = null, trail = [], sweep = false, label, onPick }) {
  const rows = GRID.length;
  const columns = GRID[0].length;
  const cellW = MAP.width / columns;
  const cellH = MAP.height / rows;
  const marker = point && toMap(point);
  const handleClick = onPick ? (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const u = ((event.clientX - box.left) / box.width) * 640;
    const v = ((event.clientY - box.top) / box.height) * 290;
    const x = TUNING_BOUNDS.x[0] + ((u - MAP.x) / MAP.width) * (TUNING_BOUNDS.x[1] - TUNING_BOUNDS.x[0]);
    const y = TUNING_BOUNDS.y[1] - ((v - MAP.y) / MAP.height) * (TUNING_BOUNDS.y[1] - TUNING_BOUNDS.y[0]);
    onPick(inBounds([x, y]));
  } : undefined;
  return (
    <svg className={`ant-drawing ant-goal-map ${onPick ? 'is-pickable' : ''}`} viewBox="0 0 640 290" role="img" aria-label={label} onClick={handleClick}>
      {GRID.flatMap((row, rowIndex) => row.map((cell, columnIndex) => {
        const met = cell.cost <= TUNING_GOAL_DB;
        const strength = met ? 0.45 + Math.min(0.5, (TUNING_GOAL_DB - cell.cost) / 6) : 0.08 + 0.5 * Math.min(1, (cell.cost - TUNING_GOAL_DB) / 10);
        return <rect key={`${rowIndex}-${columnIndex}`} x={MAP.x + columnIndex * cellW} y={MAP.y + rowIndex * cellH} width={cellW + 0.5} height={cellH + 0.5} fill={met ? '#3bf3a1' : '#ff426f'} opacity={strength} />;
      }))}
      <rect x={MAP.x} y={MAP.y} width={MAP.width} height={MAP.height} className="ant-mode-outline" />
      {sweep && marker && <>
        <line x1={MAP.x} x2={MAP.x + MAP.width} y1={marker[1]} y2={marker[1]} className="ant-sweep-line" />
        <line y1={MAP.y} y2={MAP.y + MAP.height} x1={marker[0]} x2={marker[0]} className="ant-sweep-line ant-sweep-line-faint" />
      </>}
      {trail.map((triangle, index) => <polygon key={index} points={triangle.map((vertex) => toMap(inBounds(vertex)).map((value) => value.toFixed(1)).join(',')).join(' ')} className="ant-simplex" opacity={0.18 + 0.82 * ((index + 1) / trail.length) ** 2} />)}
      {marker && <g transform={`translate(${marker[0]} ${marker[1]})`}><circle r="8" className="ant-design-point" /><circle r="2.5" fill="#050505" /></g>}
      {[8.6, 9, 9.5, 10, 10.4].map((tick) => <text key={tick} x={toMap([tick, 0])[0]} y={MAP.y + MAP.height + 18} textAnchor="middle" className="ant-dim ant-dim-muted">{tick}</text>)}
      {[100, 300, 500, 700, 900].map((tick) => <text key={tick} x={MAP.x - 8} y={toMap([9, tick])[1] + 4} textAnchor="end" className="ant-dim ant-dim-muted">{tick}</text>)}
      <text x={MAP.x + MAP.width / 2} y="284" textAnchor="middle" className="ant-dim">patch resonance (GHz) · set by the patch length</text>
      <text x="14" y={MAP.y + MAP.height / 2} textAnchor="middle" transform={`rotate(-90 14 ${MAP.y + MAP.height / 2})`} className="ant-dim">feed reactance (Ω)</text>
    </svg>
  );
}

const initialState = { point: TUNING_START, simplex: null, trail: [], runs: 1, action: 'start' };

function reducer(state, event) {
  if (event.type === 'reset') return initialState;
  if (event.type === 'move') return { point: inBounds(event.point), simplex: null, trail: [], runs: state.runs + 1, action: 'manual' };
  if (event.type === 'optimize') {
    let simplex = state.simplex;
    let runs = state.runs;
    let action = state.action;
    const trail = [...state.trail];
    if (!simplex) {
      simplex = startSimplex(state.point);
      runs += simplex.length - 1;
      trail.push(simplex.map((vertex) => vertex.x));
      action = 'triangle built';
    }
    for (let index = 0; index < event.steps; index += 1) {
      const result = advanceSimplex(simplex);
      simplex = result.simplex;
      runs += result.evaluations;
      action = result.action;
      trail.push(simplex.map((vertex) => vertex.x));
    }
    return { point: inBounds(simplex[0].x), simplex, trail: trail.slice(-14), runs, action };
  }
  return state;
}

const actionText = {
  start: 'Starting design. Move a slider, click the map, or run the optimizer.',
  manual: 'Manual move: one new simulation run.',
  'triangle built': 'The optimizer built its first triangle of three trial designs.',
  reflect: 'Reflect: the worst corner was flipped through the other two.',
  expand: 'Expand: the flip worked, so the triangle stretched further that way.',
  contract: 'Contract: the flip overshot, so the triangle pulled back.',
  shrink: 'Shrink: nothing helped, so the triangle closed in on its best corner.',
};

const OptimizerLab = () => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const cost = tuningCost(state.point);
  const curve = useMemo(() => tuningCurve(state.point), [state.point]);
  const met = cost <= TUNING_GOAL_DB;
  const move = (axis) => (value) => dispatch({ type: 'move', point: axis === 0 ? [value, state.point[1]] : [state.point[0], value] });

  return (
    <LabFrame
      title="Walk the goal landscape"
      status={<StatusPill tone={met ? 'success' : cost <= -6 ? 'warning' : 'danger'}>{met ? 'Goal met' : 'Goal not met'} · worst {cost.toFixed(1)} dB</StatusPill>}
      stage={(
        <div className="ant-stage">
          <GoalMap point={state.point} trail={state.trail} sweep={!state.simplex} onPick={(point) => dispatch({ type: 'move', point })} label="Map of the worst in-band S11 for every combination of patch resonance and feed reactance. Green cells meet the goal." />
          <AntennaPlot
            title="S11 of the current design"
            series={[{ points: curve, color: '#ffbf48', label: 'current design' }]}
            range={{ x: [7.5, 11.5], y: [-30, 0] }} xTicks={[7.5, 8.5, 9.5, 10.5, 11.5]} yTicks={[0, -10, -20, -30]}
            xUnit="GHz" yUnit="dB" height={170}
            thresholds={[{ value: TUNING_GOAL_DB, label: 'goal: below −10 dB' }]}
            bands={[{ from: TUNING_BAND[0], to: TUNING_BAND[1], color: '#00f0ff', label: 'band 8.5–10.5 GHz', opacity: 0.07 }]}
            description="S11 of the design at the marked point on the map."
          />
          <MetricRow items={[
            { label: 'Worst S11 in band', value: cost.toFixed(1), unit: 'dB', tone: met ? 'success' : 'danger' },
            { label: 'Simulation runs used', value: state.runs },
            { label: 'Last move', value: state.action === 'start' ? '—' : state.action },
          ]} />
        </div>
      )}
      controls={(
        <>
          <RangeControl label="Patch resonance" value={Number(state.point[0].toFixed(2))} min={TUNING_BOUNDS.x[0]} max={TUNING_BOUNDS.x[1]} step={0.01} unit=" GHz" onChange={move(0)} hint="A sweep of the patch length moves along the horizontal line." />
          <RangeControl label="Feed reactance" value={Number(state.point[1].toFixed(0))} min={TUNING_BOUNDS.y[0]} max={TUNING_BOUNDS.y[1]} step={5} unit=" Ω" onChange={move(1)} hint="A sweep of the probe length moves along the vertical line." />
          <ActionRow>
            <button type="button" className="studio-button" onClick={() => dispatch({ type: 'optimize', steps: 1 })}>Optimizer: 1 step</button>
            <button type="button" className="studio-button" onClick={() => dispatch({ type: 'optimize', steps: 10 })}>Run 10 steps</button>
            <button type="button" className="studio-button ant-button-quiet" onClick={() => dispatch({ type: 'reset' })}>Reset</button>
          </ActionRow>
        </>
      )}
      description="Each point on the map is one design. Its colour is the worst S11 inside 8.5–10.5 GHz: green meets the goal. A sweep moves along one line; the Nelder–Mead optimizer moves a triangle of three designs, always away from its worst corner."
      formula="goal: max S11(f) in band < −10 dB"
      prompt="First try to reach green with the two sliders and count your runs. Reset, then press Run 10 steps and compare the count."
      note={actionText[state.action] ?? state.action}
    />
  );
};

export default OptimizerLab;
