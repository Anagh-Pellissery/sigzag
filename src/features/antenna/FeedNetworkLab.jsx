import React, { useMemo, useState } from 'react';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from '../communication/LabControls';
import { AntennaPlot, MetricRow } from './AntennaViews';
import { bandwidthFromSweep, binomialTwoSection, guidedWavelengthMm, microstripEffectivePermittivity, microstripWidthForImpedance, quarterWaveImpedance, s11Sweep, transformerInputImpedance, worstInBand } from './antennaMath';

const Z0 = 50;
const F0 = 9.5;
const ER = 3.5;
const HEIGHT = 1.5;
const BAND = [8.5, 10.5];
const SWEEP = { start: 6, end: 13, count: 351 };

const lineWidth = (impedance) => microstripWidthForImpedance(impedance, HEIGHT, ER);
const quarterWave = (impedance) => guidedWavelengthMm(F0, microstripEffectivePermittivity(lineWidth(impedance), HEIGHT, ER)) / 4;
const px = (millimetres) => Math.min(84, Math.max(3, millimetres * 9));

// Side-by-side line sections, drawn with their real relative widths.
export function TransformerDrawing({ load, sections, lengthPercent = 100 }) {
  const outer = sections.length > 1 ? 140 : 190;
  const inner = sections.length > 1 ? 125 : 170;
  const parts = [
    { label: `${Z0} Ω line`, impedance: Z0, span: outer, tone: 'feed' },
    ...sections.map((impedance) => ({ label: `λg/4 · ${impedance.toFixed(1)} Ω`, impedance, span: inner * (lengthPercent / 100), tone: 'match', length: quarterWave(impedance) * (lengthPercent / 100) })),
    { label: `${load} Ω load side`, impedance: load, span: outer, tone: 'load' },
  ];
  const total = parts.reduce((sum, part) => sum + part.span, 0);
  let cursor = 320 - total / 2;
  return (
    <svg className="ant-drawing" viewBox="0 0 640 200" role="img" aria-label={`A ${Z0} ohm line joined to a ${load} ohm load through ${sections.length} quarter-wave section${sections.length === 1 ? '' : 's'}.`}>
      <rect x="20" y="20" width="600" height="150" className="ant-substrate" rx="8" />
      {parts.map((part) => {
        const x = cursor;
        cursor += part.span;
        const w = px(lineWidth(part.impedance));
        return (
          <g key={part.label + x}>
            <rect x={x} y={95 - w / 2} width={part.span} height={w} className={`ant-metal ${part.tone === 'match' ? 'ant-metal-hot' : ''}`} opacity={part.tone === 'load' ? 0.7 : 1} />
            <text x={x + part.span / 2} y={95 - w / 2 - 10} textAnchor="middle" className="ant-dim">{part.label}</text>
            <text x={x + part.span / 2} y={95 + w / 2 + 18} textAnchor="middle" className="ant-dim ant-dim-muted">{lineWidth(part.impedance).toFixed(2)} mm wide</text>
            {part.length && <text x={x + part.span / 2} y={95 + w / 2 + 34} textAnchor="middle" className="ant-dim ant-dim-muted">{part.length.toFixed(2)} mm long</text>}
          </g>
        );
      })}
    </svg>
  );
}

function FeedTree() {
  const zq = quarterWaveImpedance(Z0, Z0 / 2);
  const thin = px(lineWidth(Z0)) * 0.42;
  const wide = px(lineWidth(zq)) * 0.42;
  const patches = [[130, 50], [130, 200], [510, 50], [510, 200]];
  return (
    <svg className="ant-drawing" viewBox="0 0 640 290" role="img" aria-label="Corporate feed for a two by two array: four fifty ohm patches joined in pairs, each junction matched with a 35.4 ohm quarter-wave section.">
      {patches.map(([x, y]) => <rect key={`${x}-${y}`} x={x - 34} y={y - 22} width="68" height="44" className="ant-patch" />)}
      {[130, 510].map((x) => <rect key={x} x={x - thin / 2} y="72" width={thin} height="106" className="ant-metal" />)}
      {[[130, 1], [510, -1]].map(([x, direction]) => (
        <g key={x}>
          <rect x={direction > 0 ? x : x - 90} y={125 - wide / 2} width="90" height={wide} className="ant-metal ant-metal-hot" />
          <rect x={direction > 0 ? x + 90 : 320} y={125 - thin / 2} width="100" height={thin} className="ant-metal" />
          <circle cx={x} cy="125" r="4" className="ant-feed-point" />
          <text x={x + direction * 14} y="113" textAnchor={direction > 0 ? 'start' : 'end'} className="ant-dim">{zq.toFixed(1)} Ω · λg/4</text>
          <text x={x - direction * 10} y="129" textAnchor={direction > 0 ? 'end' : 'start'} className="ant-dim ant-dim-muted">25 Ω here</text>
        </g>
      ))}
      <rect x={320 - wide / 2} y="125" width={wide} height="70" className="ant-metal ant-metal-hot" />
      <rect x={320 - thin / 2} y="195" width={thin} height="70" className="ant-metal" />
      <circle cx="320" cy="125" r="4" className="ant-feed-point" />
      <text x="334" y="165" className="ant-dim">{zq.toFixed(1)} Ω · λg/4</text>
      <text x="334" y="240" className="ant-dim">50 Ω port</text>
      <text x="320" y="110" textAnchor="middle" className="ant-dim ant-dim-muted">two 50 Ω lines meet: 25 Ω</text>
      <text x="130" y="24" textAnchor="middle" className="ant-dim ant-dim-muted">50 Ω patches</text>
      <text x="510" y="24" textAnchor="middle" className="ant-dim ant-dim-muted">50 Ω patches</text>
      <text x="20" y="280" className="ant-dim ant-dim-muted">impedance view · line lengths and phasing not to scale</text>
    </svg>
  );
}

const FeedNetworkLab = () => {
  const [view, setView] = useState('transformer');
  const [load, setLoad] = useState(100);
  const [sectionCount, setSectionCount] = useState('1');
  const [impedanceOffset, setImpedanceOffset] = useState(0);
  const [lengthPercent, setLengthPercent] = useState(100);

  const model = useMemo(() => {
    const ideal = sectionCount === '1' ? [quarterWaveImpedance(Z0, load)] : binomialTwoSection(Z0, load);
    const sections = ideal.map((impedance) => impedance * (1 + impedanceOffset / 100));
    const curve = s11Sweep((frequency) => transformerInputImpedance(frequency, { load, sections, f0: F0, lengthScale: lengthPercent / 100 }), { ...SWEEP, z0: Z0 });
    const direct = s11Sweep(() => load, { ...SWEEP, z0: Z0 });
    return { ideal, sections, curve, direct, band20: bandwidthFromSweep(curve, -20), worst: worstInBand(curve, BAND[0], BAND[1]) };
  }, [load, sectionCount, impedanceOffset, lengthPercent]);

  const tone = model.worst <= -20 ? 'success' : model.worst <= -10 ? 'cyan' : 'danger';

  return (
    <LabFrame
      title="Hide a mismatch with a quarter wavelength"
      status={<StatusPill tone={tone}>Worst in band: {model.worst.toFixed(1)} dB</StatusPill>}
      stage={(
        <div className="ant-stage">
          {view === 'tree' ? <FeedTree /> : <TransformerDrawing load={load} sections={model.sections} lengthPercent={lengthPercent} />}
          <AntennaPlot
            title={`S11 looking into the transformer · ${Z0} Ω → ${load} Ω`}
            series={[
              { points: model.direct, color: '#7b8290', label: 'direct connection', dashed: true, width: 1.4 },
              { points: model.curve, color: '#00f0ff', label: `${model.sections.length}-section transformer` },
            ]}
            range={{ x: [SWEEP.start, SWEEP.end], y: [-50, 0] }} xTicks={[6, 7, 8, 9, 10, 11, 12, 13]} yTicks={[0, -10, -20, -30, -40, -50]}
            xUnit="GHz" yUnit="dB" height={230}
            thresholds={[{ value: -20, label: '−20 dB (1% reflected)' }]}
            bands={[{ from: BAND[0], to: BAND[1], color: '#3bf3a1', label: 'antenna band 8.5–10.5 GHz', opacity: 0.08 }]}
            description="Reflection of the matching section against frequency, compared with a direct connection."
          />
          <MetricRow items={[
            ...model.ideal.map((impedance, index) => ({ label: model.ideal.length > 1 ? `Ideal Z${index + 1}` : 'Ideal Z_q', value: impedance.toFixed(1), unit: 'Ω' })),
            { label: 'Section width', value: model.sections.map((impedance) => lineWidth(impedance).toFixed(2)).join(' / '), unit: 'mm' },
            { label: 'Quarter-wave length', value: (quarterWave(model.sections[0]) * (lengthPercent / 100)).toFixed(2), unit: 'mm' },
            { label: '−20 dB match width', value: model.band20.best ? (model.band20.best.width).toFixed(2) : '0', unit: 'GHz' },
          ]} />
        </div>
      )}
      controls={(
        <>
          <SegmentedControl label="Drawing" value={view} onChange={setView} options={[{ value: 'transformer', label: 'Transformer' }, { value: 'tree', label: '2×2 feed tree' }]} />
          <RangeControl label="Load impedance" value={load} min={15} max={250} step={5} unit=" Ω" onChange={setLoad} hint="25 Ω = two 50 Ω branches in parallel. 100 Ω = one branch of a 50 Ω split." />
          <SegmentedControl label="Sections" value={sectionCount} onChange={setSectionCount} options={[{ value: '1', label: 'One' }, { value: '2', label: 'Two (binomial)' }]} />
          <RangeControl label="Section impedance error" value={impedanceOffset} min={-25} max={25} step={1} unit=" %" onChange={setImpedanceOffset} hint="A strip etched too narrow has a higher impedance." />
          <RangeControl label="Section length" value={lengthPercent} min={75} max={125} step={1} unit=" % of λg/4" onChange={setLengthPercent} hint="Length moves the null in frequency." />
        </>
      )}
      description="A quarter-wave line of impedance √(Z₀·Z_L) makes the load look like Z₀ at its design frequency. Its impedance sets how deep the match is; its length sets where the match sits. Widths are for εr 3.5 on 1.5 mm."
      formula="Z_q = √(Z₀ · Z_L)"
      prompt="Set the load to 25 Ω and note the 35.4 Ω section. Stretch the length to 110% and watch the null slide down in frequency, then try two sections."
      note={Math.abs(lengthPercent - 100) > 2 ? `The section is a quarter wave at ${(F0 * 100 / lengthPercent).toFixed(2)} GHz now, so the null has moved there.` : impedanceOffset !== 0 ? 'The null stays at 9.5 GHz but is shallower: a wrong impedance limits the depth of the match.' : 'Ideal dimensions: the reflections from both ends of the section cancel exactly at 9.5 GHz.'}
    />
  );
};

export default FeedNetworkLab;
