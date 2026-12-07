import React, { useMemo, useState } from 'react';
import { LabFrame, RangeControl, StatusPill } from '../communication/LabControls';
import { AntennaPlot, MetricRow } from './AntennaViews';
import { guidedWavelengthMm, matchMetrics, microstripEffectivePermittivity, microstripImpedance, microstripWidthForImpedance, reflectionCoefficient, standingWave } from './antennaMath';

const FREQUENCY = 9.5;

export function CrossSection({ width, height, er }) {
  const scale = 34;
  const strip = Math.min(width * scale, 420);
  const slab = Math.min(height * scale * 1.6, 120);
  const cx = 320;
  const ground = 196;
  const top = ground - slab;
  const lines = [-0.4, -0.2, 0, 0.2, 0.4];
  return (
    <svg className="ant-drawing" viewBox="0 0 640 240" role="img" aria-label={`Microstrip cross-section: strip ${width.toFixed(2)} millimetres wide on ${height.toFixed(2)} millimetres of dielectric, relative permittivity ${er}.`}>
      <rect x="40" y={top} width="560" height={slab} className="ant-substrate" />
      <rect x="40" y={ground} width="560" height="9" className="ant-metal" />
      <rect x={cx - strip / 2} y={top - 8} width={strip} height="8" className="ant-metal ant-metal-hot" />
      {lines.map((offset) => <line key={offset} x1={cx + offset * strip} x2={cx + offset * strip} y1={top + 2} y2={ground - 2} className="ant-field-line" markerEnd="url(#ant-arrow)" />)}
      {[-1, 1].map((side) => <path key={side} d={`M ${cx + side * strip / 2} ${top - 4} C ${cx + side * (strip / 2 + 46)} ${top - 34}, ${cx + side * (strip / 2 + 58)} ${ground - 30}, ${cx + side * (strip / 2 + 30)} ${ground - 2}`} className="ant-field-line ant-field-fringe" markerEnd="url(#ant-arrow)" />)}
      <defs><marker id="ant-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 Z" className="ant-arrow-head" /></marker></defs>
      <text x={cx} y={top - 20} textAnchor="middle" className="ant-dim">W = {width.toFixed(2)} mm</text>
      <text x="52" y={top + slab / 2 + 4} className="ant-dim">h = {height.toFixed(2)} mm · εr = {er.toFixed(1)}</text>
      <text x="52" y={ground + 30} className="ant-dim ant-dim-muted">ground plane</text>
      <text x="588" y={top - 20} textAnchor="end" className="ant-dim ant-dim-muted">E-field lines · quasi-TEM</text>
    </svg>
  );
}

const LineMatchLab = () => {
  const [width, setWidth] = useState(2);
  const [height, setHeight] = useState(1.5);
  const [er, setEr] = useState(3.5);
  const [load, setLoad] = useState(100);

  const line = useMemo(() => {
    const z0 = microstripImpedance(width, height, er);
    const eeff = microstripEffectivePermittivity(width, height, er);
    return { z0, eeff, guided: guidedWavelengthMm(FREQUENCY, eeff), width50: microstripWidthForImpedance(50, height, er) };
  }, [width, height, er]);

  const gamma = reflectionCoefficient(load, line.z0);
  const match = matchMetrics(gamma.magnitude);
  const wave = useMemo(() => standingWave({ re: (load - line.z0) / (load + line.z0), im: 0 }), [load, line.z0]);
  const near50 = Math.abs(line.z0 - 50) < 1;

  return (
    <LabFrame
      title="A width becomes an impedance"
      status={<StatusPill tone={near50 ? 'success' : 'cyan'}>Z₀ = {line.z0.toFixed(1)} Ω</StatusPill>}
      stage={(
        <div className="ant-stage">
          <CrossSection width={width} height={height} er={er} />
          <AntennaPlot
            title={`Voltage along the line · load ${load} Ω on a ${line.z0.toFixed(0)} Ω line`}
            series={[{ points: wave, color: '#00f0ff', label: '|V| standing wave' }]}
            range={{ x: [0, 1.5], y: [0, 2] }} xTicks={[0, 0.25, 0.5, 0.75, 1, 1.25, 1.5]} yTicks={[0, 0.5, 1, 1.5, 2]}
            xUnit="distance from load (λg)" yUnit="|V|" height={190}
            thresholds={[{ value: 1, label: 'matched line (flat)', color: '#7b8290' }]}
            description="Standing-wave voltage magnitude against distance from the load."
          />
          <MetricRow items={[
            { label: 'Effective εr', value: line.eeff.toFixed(2) },
            { label: `λg at ${FREQUENCY} GHz`, value: line.guided.toFixed(2), unit: 'mm' },
            { label: '|Γ|', value: gamma.magnitude.toFixed(3) },
            { label: 'S11', value: match.s11Db < -60 ? '< −60' : match.s11Db.toFixed(1), unit: 'dB', tone: match.s11Db <= -10 ? 'success' : 'danger' },
            { label: 'VSWR', value: match.vswr > 99 ? '> 99' : match.vswr.toFixed(2) },
            { label: 'Power delivered', value: match.deliveredPowerPercent.toFixed(1), unit: '%' },
          ]} />
        </div>
      )}
      controls={(
        <>
          <RangeControl label="Strip width" value={width} min={0.2} max={8} step={0.05} unit=" mm" onChange={setWidth} hint={`50 Ω needs ${line.width50.toFixed(2)} mm on this substrate.`} />
          <RangeControl label="Substrate height" value={height} min={0.2} max={3} step={0.05} unit=" mm" onChange={setHeight} />
          <RangeControl label="Relative permittivity" value={er} min={1} max={10} step={0.1} onChange={setEr} hint="Polyimide ≈ 3.5 · FR-4 ≈ 4.4 · PTFE ≈ 2.2" />
          <RangeControl label="Load resistance" value={load} min={5} max={300} step={5} unit=" Ω" onChange={setLoad} hint="What the line is connected to." />
        </>
      )}
      description="The strip and the ground plane form a two-conductor line. Its characteristic impedance depends on the ratio of strip width to substrate height and on the permittivity, so the same 50 Ω needs a different width on every stack-up."
      formula="Γ = (Z_L − Z₀) / (Z_L + Z₀)"
      prompt="Set the height to 0.35 mm and find the 50 Ω width again. Then set the load to twice Z₀ and read the VSWR: it equals the impedance ratio."
      note={match.s11Db <= -10 ? `Good match: only ${match.reflectedPowerPercent.toFixed(1)}% of the power is reflected.` : `${match.reflectedPowerPercent.toFixed(0)}% of the power is reflected. Bring the load and Z₀ closer together.`}
    />
  );
};

export default LineMatchLab;
