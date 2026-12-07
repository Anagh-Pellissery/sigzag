import React, { useEffect, useState } from 'react';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from '../communication/LabControls';
import { MetricRow } from './AntennaViews';
import { polarizationEllipse, polarizationLossFactor, polarizationState } from './antennaMath';

const DEG = Math.PI / 180;
const SCALE = 82;

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useFieldPhase(running) {
  const [phase, setPhase] = useState(0.7);
  useEffect(() => {
    if (!running) return undefined;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      const elapsed = now - last;
      last = now;
      setPhase((value) => (value + elapsed * 0.0022) % (Math.PI * 2));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);
  return phase;
}

const toPath = (points, cx, cy) => points.map(([x, y], index) => `${index ? 'L' : 'M'} ${(cx + x * SCALE).toFixed(1)} ${(cy - y * SCALE).toFixed(1)}`).join(' ');

// The wave travels out of the screen towards the viewer.
export function PolarizationFigure({ wave, ghost = null, phase = 0.7, receiveDeg = null, label }) {
  const cx = 320;
  const cy = 150;
  const tip = [wave.ax * Math.cos(phase), wave.ay * Math.cos(phase + wave.phaseDeg * DEG)];
  return (
    <svg className="ant-drawing ant-polarization" viewBox="0 0 640 300" role="img" aria-label={label}>
      <defs><marker id="ant-field-head" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#fff" /></marker></defs>
      <circle cx={cx} cy={cy} r={SCALE} className="ant-polar-ring" />
      <line x1={cx - 150} x2={cx + 150} y1={cy} y2={cy} className="ant-polar-spoke" />
      <line x1={cx} x2={cx} y1={cy - 126} y2={cy + 126} className="ant-polar-spoke" />
      <text x={cx + 154} y={cy + 4} className="ant-dim">co-pol (x)</text>
      <text x={cx} y={cy - 132} textAnchor="middle" className="ant-dim">cross-pol (y)</text>
      {receiveDeg !== null && <g transform={`rotate(${-receiveDeg} ${cx} ${cy})`}><line x1={cx - 132} x2={cx + 132} y1={cy} y2={cy} className="ant-receive-line" /></g>}
      {receiveDeg !== null && <g><line x1="16" x2="40" y1="284" y2="284" className="ant-receive-line" /><text x="48" y="288" className="ant-dim ant-dim-amber">receive antenna</text></g>}
      {ghost && <path d={toPath(polarizationEllipse(ghost), cx, cy)} className="ant-ellipse ant-ellipse-ghost" />}
      <path d={toPath(polarizationEllipse(wave), cx, cy)} className="ant-ellipse" />
      <line x1={cx} y1={cy} x2={cx + tip[0] * SCALE} y2={cy - tip[1] * SCALE} className="ant-field-vector" markerEnd="url(#ant-field-head)" />
    </svg>
  );
}

const senseLabel = { left: 'left-hand', right: 'right-hand', none: '' };

const PolarizationLab = () => {
  const [ay, setAy] = useState(0.35);
  const [phaseDeg, setPhaseDeg] = useState(60);
  const [receiveDeg, setReceiveDeg] = useState(0);
  const [pair, setPair] = useState('single');
  const [motion, setMotion] = useState(() => (prefersReducedMotion() ? 'freeze' : 'animate'));
  const phase = useFieldPhase(motion === 'animate');

  const element = { ax: 1, ay, phaseDeg };
  // A mirrored partner fed in antiphase has the same co-polar field and the opposite cross-polar field.
  const wave = pair === 'mirrored' ? { ax: 1, ay: 0, phaseDeg } : element;
  const state = polarizationState(wave);
  const loss = polarizationLossFactor(wave, receiveDeg);
  const lossDb = loss < 1e-6 ? -Infinity : 10 * Math.log10(loss);

  const typeLabel = state.type === 'linear' ? 'Linear' : `${state.type === 'circular' ? 'Circular' : 'Elliptical'} · ${senseLabel[state.sense]}`;
  const crossTone = !Number.isFinite(state.crossPolDb) || state.crossPolDb <= -20 ? 'success' : state.crossPolDb <= -10 ? 'cyan' : 'warning';

  return (
    <LabFrame
      title="Follow the tip of the field"
      status={<StatusPill tone={state.type === 'linear' ? 'success' : state.type === 'circular' ? 'violet' : 'cyan'}>{typeLabel}</StatusPill>}
      stage={(
        <div className="ant-stage">
          <PolarizationFigure wave={wave} ghost={pair === 'mirrored' ? element : null} phase={phase} receiveDeg={receiveDeg} label={`Polarization ellipse: ${typeLabel}, axial ratio ${Number.isFinite(state.axialRatioDb) ? `${state.axialRatioDb.toFixed(1)} decibels` : 'infinite'}.`} />
          <MetricRow items={[
            { label: 'Axial ratio', value: Number.isFinite(state.axialRatioDb) ? state.axialRatioDb.toFixed(1) : '∞', unit: 'dB' },
            { label: 'Ellipse tilt', value: state.tiltDeg.toFixed(0), unit: '°' },
            { label: 'Cross-pol level', value: Number.isFinite(state.crossPolDb) ? state.crossPolDb.toFixed(1) : '−∞', unit: 'dB', tone: crossTone },
            { label: 'Received by the tilted antenna', value: (loss * 100).toFixed(0), unit: '%' },
            { label: 'Polarization loss', value: Number.isFinite(lossDb) ? lossDb.toFixed(1) : '−∞', unit: 'dB' },
          ]} />
        </div>
      )}
      controls={(
        <>
          <RangeControl label="Cross-pol amplitude" value={ay} min={0} max={1.5} step={0.05} onChange={setAy} hint="Size of the field at right angles, relative to the wanted field." />
          <RangeControl label="Phase difference" value={phaseDeg} min={-180} max={180} step={5} unit="°" onChange={setPhaseDeg} hint="0° or 180° keeps the field on a line. ±90° opens it fully." />
          <RangeControl label="Receive antenna tilt" value={receiveDeg} min={-90} max={90} step={5} unit="°" onChange={setReceiveDeg} hint="0° is aligned with the wanted field." />
          <SegmentedControl label="Element" value={pair} onChange={setPair} options={[{ value: 'single', label: 'Single' }, { value: 'mirrored', label: 'Mirrored pair' }]} />
          <SegmentedControl label="Motion" value={motion} onChange={setMotion} options={[{ value: 'animate', label: 'Animate' }, { value: 'freeze', label: 'Freeze' }]} />
        </>
      )}
      description="Looking at the wave head-on, the tip of the electric field traces a line, an ellipse, or a circle. The wanted direction is the co-polar axis; anything along the other axis is cross-polarization."
      formula="AR = major axis / minor axis"
      prompt="Set the amplitude to 1 and the phase to −90° for right-hand circular polarization. Then return to 0.35 and switch to the mirrored pair."
      note={pair === 'mirrored'
        ? 'The dashed ellipse is one element. Its mirrored partner has the opposite cross-polar field, so at broadside the pair is purely co-polar.'
        : state.type === 'circular' ? 'A circularly polarized wave is received equally at any tilt: always half the power by a linear antenna.'
          : `A linear receive antenna tilted ${receiveDeg}° collects ${(loss * 100).toFixed(0)}% of the power.`}
    />
  );
};

export default PolarizationLab;
