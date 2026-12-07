import React, { useMemo, useState } from 'react';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from '../communication/LabControls';
import { modeCoupling, modeCurrent, modeField, patchModeFrequency } from './antennaMath';

const LENGTH = 7.26;
const HEIGHT = 1.5;
const ER = 3.5;
const BAND = [8.5, 10.5];
const MODES = [[1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [2, 0]];
const COLS = 30;
const ROWS = 18;

const modeName = ([m, n]) => `TM${m}${n}`;

// Top view, drawn like the patch designer: W runs left→right (v), L runs bottom→top (u). The feed enters at the bottom edge.
export function ModeMap({ m, n, ratio, view = 'field', feedV = null, pinV = null, label }) {
  const lengthPx = Math.min(210, 500 / ratio);
  const widthPx = lengthPx * ratio;
  const x0 = 320 - widthPx / 2;
  const y0 = 140 - lengthPx / 2;
  const cellW = widthPx / COLS;
  const cellH = lengthPx / ROWS;
  const cells = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const u = 1 - (row + 0.5) / ROWS;
      const v = (col + 0.5) / COLS;
      const value = modeField(m, n, u, v);
      cells.push(<rect key={`${row}-${col}`} x={x0 + col * cellW} y={y0 + row * cellH} width={cellW + 0.6} height={cellH + 0.6} fill={value >= 0 ? '#00f0ff' : '#ff426f'} opacity={0.06 + 0.8 * Math.abs(value)} />);
    }
  }
  const arrows = [];
  if (view === 'current') {
    const peak = Math.max(m, n / ratio, 1e-6);
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 10; col += 1) {
        const u = 1 - (row + 0.5) / 5;
        const v = (col + 0.5) / 10;
        const [alongLength, alongWidth] = modeCurrent(m, n, u, v, 1, ratio);
        const size = Math.hypot(alongLength, alongWidth) / peak;
        if (size < 0.08) continue;
        const cx = x0 + v * widthPx;
        const cy = y0 + (1 - u) * lengthPx;
        const reach = 13 * Math.min(1, size);
        const dx = (alongWidth / Math.hypot(alongLength, alongWidth)) * reach;
        const dy = (-alongLength / Math.hypot(alongLength, alongWidth)) * reach;
        arrows.push(<line key={`${row}-${col}`} x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} className="ant-current-arrow" opacity={0.35 + 0.65 * size} markerEnd="url(#ant-current-head)" />);
      }
    }
  }
  const pins = pinV === null ? [] : [...new Set([pinV, 1 - pinV])];
  return (
    <svg className="ant-drawing ant-mode-map" viewBox="0 0 640 300" role="img" aria-label={label}>
      <defs><marker id="ant-current-head" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#fff" /></marker></defs>
      {cells}
      <rect x={x0} y={y0} width={widthPx} height={lengthPx} className="ant-mode-outline" />
      {arrows}
      {feedV !== null && <g transform={`translate(${x0 + feedV * widthPx} ${y0 + lengthPx})`}><rect x="-3" y="0" width="6" height="36" className="ant-metal ant-metal-hot" /><circle r="5" className="ant-feed-point" /><text x="12" y="30" className="ant-dim">feed</text></g>}
      {pins.map((v) => <g key={v} transform={`translate(${x0 + v * widthPx} ${y0 + lengthPx / 2})`}><circle r="6.5" className="ant-pin" /><circle r="2" fill="#050505" /></g>)}
      <text x="320" y={y0 - 10} textAnchor="middle" className="ant-dim ant-dim-muted">width W → (n half-waves)</text>
      <text x={x0 - 12} y="140" textAnchor="middle" transform={`rotate(-90 ${x0 - 12} 140)`} className="ant-dim ant-dim-muted">length L → (m)</text>
      <text x="16" y="288" className="ant-dim"><tspan fill="#00f0ff">■</tspan> +Ez <tspan fill="#ff426f" dx="10">■</tspan> −Ez <tspan fill="#8c9199" dx="10">dark = null</tspan></text>
    </svg>
  );
}

const CavityModesLab = () => {
  const [selected, setSelected] = useState('0,2');
  const [ratio, setRatio] = useState(2.1);
  const [view, setView] = useState('field');
  const [feedV, setFeedV] = useState(0.5);
  const [pin, setPin] = useState('off');
  const [pinV, setPinV] = useState(0.5);

  const width = LENGTH * ratio;
  const [m, n] = selected.split(',').map(Number);
  const rows = useMemo(() => MODES.map((mode) => {
    const frequency = patchModeFrequency({ m: mode[0], n: mode[1], length: LENGTH, width, height: HEIGHT, er: ER });
    const pinLoad = pin === 'on' ? modeCoupling(mode[0], mode[1], 0.5, pinV) : 0;
    const inBand = frequency >= BAND[0] && frequency <= BAND[1];
    return { mode, key: mode.join(','), frequency, excited: modeCoupling(mode[0], mode[1], 0, feedV), pinLoad, inBand: inBand && pinLoad < 0.5, pushed: inBand && pinLoad >= 0.5 };
  }), [width, feedV, pin, pinV]);

  const wanted = rows[0];
  const intruders = rows.filter((row) => row.key !== '1,0' && row.inBand && row.excited > 0.05);
  const status = intruders.length
    ? { tone: 'danger', label: `${modeName(intruders[0].mode)} is inside the band` }
    : wanted.pinLoad > 0.2 ? { tone: 'warning', label: 'Pin is loading TM10' }
      : { tone: 'success', label: 'Only TM10 radiates in band' };

  const note = intruders.length
    ? `${modeName(intruders[0].mode)} resonates at ${intruders[0].frequency.toFixed(2)} GHz and the feed excites it. Narrow the patch, or switch the pins on and place them on its field maximum.`
    : pin === 'on' && wanted.pinLoad < 0.05
      ? 'The pins sit on the TM10 null line, so the wanted mode does not notice them. Any mode with a strong field there is pushed up in frequency.'
      : 'TM10 is the only excited mode between 8.5 and 10.5 GHz: one clean broadside beam.';

  return (
    <LabFrame
      title="Standing waves under the patch"
      status={<StatusPill tone={status.tone}>{status.label}</StatusPill>}
      stage={(
        <div className="ant-stage">
          <ModeMap m={m} n={n} ratio={ratio} view={view} feedV={feedV} pinV={pin === 'on' ? pinV : null} label={`${view === 'field' ? 'Vertical electric field' : 'Surface current'} of mode TM${m}${n} on a patch ${LENGTH} millimetres long and ${width.toFixed(1)} millimetres wide.`} />
          <div className="ant-mode-table" role="table" aria-label="Cavity modes of this patch">
            <div role="row" className="ant-mode-head"><span role="columnheader">Mode</span><span role="columnheader">Resonance</span><span role="columnheader">Excited by the feed</span><span role="columnheader">Loaded by the pins</span></div>
            {rows.map((row) => (
              <button type="button" role="row" key={row.key} className={`${row.key === selected ? 'is-active' : ''} ${row.key === '1,0' ? 'is-wanted' : row.inBand ? 'is-in-band' : ''}`} aria-pressed={row.key === selected} onClick={() => setSelected(row.key)}>
                <strong role="cell">{modeName(row.mode)}{row.key === '1,0' && <em> wanted</em>}</strong>
                <span role="cell">{row.frequency.toFixed(2)} GHz{row.inBand && <em> in band</em>}{row.pushed && <em> pushed up</em>}</span>
                <span role="cell" className="ant-bar"><i style={{ width: `${row.excited * 100}%` }} /><b>{(row.excited * 100).toFixed(0)}%</b></span>
                <span role="cell" className="ant-bar ant-bar-pin"><i style={{ width: `${row.pinLoad * 100}%` }} /><b>{pin === 'on' ? `${(row.pinLoad * 100).toFixed(0)}%` : '—'}</b></span>
              </button>
            ))}
          </div>
        </div>
      )}
      controls={(
        <>
          <SegmentedControl label="Show" value={view} onChange={setView} options={[{ value: 'field', label: 'E-field (Ez)' }, { value: 'current', label: 'Surface current' }]} />
          <RangeControl label="Patch width" value={Number(width.toFixed(2))} min={Number((LENGTH * 0.8).toFixed(2))} max={Number((LENGTH * 2.4).toFixed(2))} step={0.1} unit=" mm" onChange={(value) => setRatio(value / LENGTH)} hint={`Length is fixed at ${LENGTH} mm. Width ÷ length = ${ratio.toFixed(2)}.`} />
          <RangeControl label="Feed position across the width" value={feedV} min={0} max={1} step={0.05} onChange={setFeedV} hint="0.5 is the centre line." />
          <SegmentedControl label="Shorting pins" value={pin} onChange={setPin} options={[{ value: 'off', label: 'None' }, { value: 'on', label: 'Mirrored pair' }]} />
          {pin === 'on' && <RangeControl label="Pin position across the width" value={pinV} min={0} max={0.5} step={0.025} onChange={setPinV} hint="Pins sit on the TM10 null line, halfway along the length. A mode loaded above 50% is treated as pushed out of the band." />}
        </>
      )}
      description="The space under the patch is a thin cavity. Its field can only stand in whole numbers of half-waves along the length (m) and the width (n). Each pattern is a mode with its own resonant frequency. A feed excites a mode only if it touches that mode where the field is non-zero."
      formula="f_mn = c / (2√ε_eff) · √((m / L)² + (n / W)²)"
      prompt="TM02 starts inside the band because the patch is about twice as wide as it is long. Narrow the patch until it leaves. Then widen it again, switch the pins on, and slide them to where TM02 is loaded but TM10 is not."
      note={note}
    />
  );
};

export default CavityModesLab;
