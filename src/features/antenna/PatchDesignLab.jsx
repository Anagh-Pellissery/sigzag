import React, { useMemo, useState } from 'react';
import { LabFrame, RangeControl, StatusPill } from '../communication/LabControls';
import { AntennaPlot, MetricRow } from './AntennaViews';
import { insetForResistance, insetResistance, matchMetrics, microstripWidthForImpedance, patchDesign, patchEdgeResistance, reflectionCoefficient } from './antennaMath';

function PatchDrawing({ design, inset, feedWidth }) {
  const scale = Math.min(300 / design.width, 150 / design.length);
  const w = design.width * scale;
  const l = design.length * scale;
  const fringe = design.deltaL * scale;
  const cx = 320;
  const top = 44;
  const bottom = top + l;
  const line = Math.max(3, feedWidth * scale);
  const depth = inset * scale;
  const gap = Math.max(4, line * 0.45);
  return (
    <svg className="ant-drawing" viewBox="0 0 640 290" role="img" aria-label={`Top view of a ${design.width.toFixed(2)} by ${design.length.toFixed(2)} millimetre patch with a ${inset.toFixed(2)} millimetre inset feed.`}>
      <rect x={cx - w / 2} y={top - fringe} width={w} height={l + 2 * fringe} className="ant-fringe" />
      <path d={`M ${cx - w / 2} ${top} H ${cx + w / 2} V ${bottom} H ${cx + line / 2 + gap} V ${bottom - depth} H ${cx - line / 2 - gap} V ${bottom} H ${cx - w / 2} Z`} className="ant-patch" />
      <rect x={cx - line / 2} y={bottom - depth} width={line} height={depth + 62} className="ant-metal ant-metal-hot" />
      <circle cx={cx} cy={bottom - depth} r="4.5" className="ant-feed-point" />
      <line x1={cx - w / 2} x2={cx + w / 2} y1={top - fringe - 12} y2={top - fringe - 12} className="ant-dim-line" />
      <text x={cx} y={top - fringe - 18} textAnchor="middle" className="ant-dim">W = {design.width.toFixed(2)} mm</text>
      <line x1={cx + w / 2 + 16} x2={cx + w / 2 + 16} y1={top} y2={bottom} className="ant-dim-line" />
      <text x={cx + w / 2 + 24} y={top + l / 2 + 4} className="ant-dim">L = {design.length.toFixed(2)} mm</text>
      <text x={cx - w / 2 - 12} y={top - fringe / 2 + 4} textAnchor="end" className="ant-dim ant-dim-muted">ΔL = {design.deltaL.toFixed(2)} mm</text>
      <text x={cx - w / 2 - 12} y={bottom - depth / 2 + 4} textAnchor="end" className="ant-dim">inset = {inset.toFixed(2)} mm</text>
      <text x={cx + line / 2 + 12} y={bottom + 50} className="ant-dim ant-dim-muted">50 Ω line · {feedWidth.toFixed(2)} mm</text>
    </svg>
  );
}

const PatchDesignLab = () => {
  const [frequencyGHz, setFrequency] = useState(9.5);
  const [er, setEr] = useState(3.5);
  const [height, setHeight] = useState(1.5);
  const [insetPercent, setInsetPercent] = useState(20);

  const model = useMemo(() => {
    const design = patchDesign({ frequencyGHz, er, height });
    const edge = patchEdgeResistance({ width: design.width, length: design.length, frequencyGHz });
    return { design, edge, ideal: insetForResistance(edge, 50, design.length), feedWidth: microstripWidthForImpedance(50, height, er) };
  }, [frequencyGHz, er, height]);

  const { design, edge, ideal, feedWidth } = model;
  const inset = (insetPercent / 100) * design.length;
  const resistance = insetResistance(edge, inset, design.length);
  const match = matchMetrics(reflectionCoefficient(Math.max(resistance, 0.01), 50).magnitude);
  const curve = useMemo(() => Array.from({ length: 101 }, (_, index) => [index / 2, insetResistance(edge, (index / 200) * design.length, design.length)]), [edge, design.length]);
  const yMax = Math.ceil(edge / 100) * 100;

  return (
    <LabFrame
      title="From a frequency to a drawing"
      status={<StatusPill tone={match.s11Db <= -20 ? 'success' : match.s11Db <= -10 ? 'cyan' : 'warning'}>{resistance.toFixed(0)} Ω at the feed · S11 {match.s11Db < -60 ? '< −60' : match.s11Db.toFixed(1)} dB</StatusPill>}
      stage={(
        <div className="ant-stage">
          <PatchDrawing design={design} inset={inset} feedWidth={feedWidth} />
          <MetricRow items={[
            { label: 'Width W', value: design.width.toFixed(2), unit: 'mm' },
            { label: 'Length L', value: design.length.toFixed(2), unit: 'mm' },
            { label: 'Effective εr', value: design.eeff.toFixed(2) },
            { label: 'Edge resistance', value: edge.toFixed(0), unit: 'Ω' },
            { label: 'Inset for 50 Ω', value: ideal.toFixed(2), unit: 'mm', tone: 'success' },
          ]} />
          <AntennaPlot
            title="Input resistance against inset depth"
            series={[{ points: curve, color: '#ffbf48', label: 'R_in = R_edge · cos²(π·y₀ / L)' }]}
            range={{ x: [0, 50], y: [0, yMax] }} xTicks={[0, 10, 20, 30, 40, 50]} yTicks={[0, yMax / 2, yMax]}
            xUnit="inset depth (% of L)" yUnit="Ω" height={150}
            thresholds={[{ value: 50, label: '50 Ω', color: '#3bf3a1' }]}
            markers={[{ x: insetPercent, y: resistance, color: '#fff', label: 'your feed' }]}
            description="Patch input resistance falling from the edge value to zero at the patch centre."
          />
        </div>
      )}
      controls={(
        <>
          <RangeControl label="Resonant frequency" value={frequencyGHz} min={1} max={12} step={0.1} unit=" GHz" onChange={setFrequency} />
          <RangeControl label="Relative permittivity" value={er} min={1} max={10} step={0.1} onChange={setEr} hint="Polyimide ≈ 3.5 · FR-4 ≈ 4.4 · PTFE ≈ 2.2" />
          <RangeControl label="Substrate height" value={height} min={0.25} max={3.2} step={0.05} unit=" mm" onChange={setHeight} />
          <RangeControl label="Inset depth" value={insetPercent} min={0} max={50} step={0.5} unit=" % of L" onChange={setInsetPercent} hint={`50 Ω sits at ${((ideal / design.length) * 100).toFixed(1)}% of the length.`} />
        </>
      )}
      description="The patch is half a guided wavelength long, shortened by the fringing fields at both radiating edges (the dashed outline). The inset feed reaches in from the edge to the point where the resistance has fallen to 50 Ω."
      formula="L = c / (2·f·√ε_eff) − 2ΔL"
      prompt="Keep 9.5 GHz, εr 3.5, 1.5 mm and move the inset until the status turns green. Then raise εr to 7 and see how much smaller the patch becomes."
      note={`The fringing fields make each end act ${design.deltaL.toFixed(2)} mm longer, so the copper is cut ${(2 * design.deltaL).toFixed(2)} mm shorter than half a guided wavelength.`}
    />
  );
};

export default PatchDesignLab;
