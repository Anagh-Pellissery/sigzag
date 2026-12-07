import React, { useMemo, useState } from 'react';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from '../communication/LabControls';
import { AntennaPlot, MetricRow } from './AntennaViews';
import { bandwidthFromSweep, dualTunedImpedance, patchBandwidthEstimate, patchDesign, qualityFactorFromBandwidth, s11Sweep } from './antennaMath';

const F0 = 9.5;
const ER = 3.5;
const TARGET = [8.5, 10.5];
const SWEEP = { start: 7.5, end: 11.5, count: 401 };

const BandwidthLab = () => {
  const [height, setHeight] = useState(1.5);
  const [resistance, setResistance] = useState(50);
  const [feed, setFeed] = useState('single');
  const [feedSlope, setFeedSlope] = useState(360);
  const [feedF0, setFeedF0] = useState(9.5);

  const q = useMemo(() => {
    const patch = patchDesign({ frequencyGHz: F0, er: ER, height });
    return qualityFactorFromBandwidth(patchBandwidthEstimate({ er: ER, height, frequencyGHz: F0, width: patch.width, length: patch.length }));
  }, [height]);

  const { curve, single, result } = useMemo(() => {
    const dual = feed === 'dual';
    const points = s11Sweep((f) => dualTunedImpedance(f, { f0: F0, q, resistance, feedF0, feedSlope: dual ? feedSlope : 0 }), SWEEP);
    return {
      curve: points,
      single: dual ? s11Sweep((f) => dualTunedImpedance(f, { f0: F0, q, resistance: 50 }), SWEEP) : null,
      result: bandwidthFromSweep(points),
    };
  }, [q, resistance, feed, feedSlope, feedF0]);

  const best = result.best;
  const covered = Boolean(best) && best.low <= TARGET[0] && best.high >= TARGET[1];
  const percent = best ? best.fractional * 100 : 0;
  const status = !best
    ? { tone: 'danger', label: 'No −10 dB band' }
    : covered ? { tone: 'success', label: `Target covered · ${percent.toFixed(1)}%` }
      : result.bands.length > 1 ? { tone: 'warning', label: `${result.bands.length} separate bands` }
        : { tone: 'cyan', label: `${percent.toFixed(1)}% bandwidth` };

  const note = !best
    ? 'S11 never reaches −10 dB. Move the resonant resistance closer to 50 Ω.'
    : result.bands.length > 1
      ? 'The hump between the dips rises above −10 dB, so the band is split. Reduce the resonant resistance or change the feed reactance until the hump drops.'
      : covered ? 'One continuous band covers 8.5–10.5 GHz. Now see how deep you can make the dips without losing the edges.'
        : feed === 'single' ? 'One resonance cannot reach 21% on this substrate. Switch to the dual-resonance feed, or thicken the substrate.'
          : 'One continuous band. Lower the Q with a thicker substrate, then retune the feed reactance to widen it.';

  return (
    <LabFrame
      title="Read the dip, then widen it"
      status={<StatusPill tone={status.tone}>{status.label}</StatusPill>}
      stage={(
        <div className="ant-stage">
          <AntennaPlot
            title="S11 against frequency"
            series={[
              ...(single ? [{ points: single, color: '#7b8290', label: 'patch alone, matched', dashed: true, width: 1.4 }] : []),
              { points: curve, color: '#ff426f', label: feed === 'dual' ? 'patch + feed resonance' : 'patch alone' },
            ]}
            range={{ x: [SWEEP.start, SWEEP.end], y: [-40, 0] }} xTicks={[7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5]} yTicks={[0, -10, -20, -30, -40]}
            xUnit="GHz" yUnit="dB" height={300}
            thresholds={[{ value: -10, label: '−10 dB limit' }]}
            bands={[
              { from: TARGET[0], to: TARGET[1], color: '#00f0ff', label: 'target 8.5–10.5 GHz', opacity: 0.07 },
              ...result.bands.map(([from, to], index) => ({ from, to, color: '#3bf3a1', opacity: 0.16, label: index === 0 ? 'achieved band' : undefined })),
            ]}
            markers={result.dips.slice(0, 3).map((dip, index) => ({ x: dip.frequency, y: dip.db, color: '#fff', label: `dip ${index + 1}` }))}
            description="Reflection coefficient in decibels against frequency, with the minus ten decibel limit and the achieved band."
          />
          <MetricRow items={[
            { label: '−10 dB band', value: best ? `${best.low.toFixed(2)}–${best.high.toFixed(2)}` : 'none', unit: best ? 'GHz' : undefined },
            { label: 'Fractional bandwidth', value: best ? percent.toFixed(1) : '0', unit: '%', tone: percent >= 20 ? 'success' : undefined },
            { label: 'Deepest dip', value: result.minDb < -40 ? '< −40' : result.minDb.toFixed(1), unit: 'dB' },
            { label: 'Dips below −10 dB', value: result.dips.length },
            { label: 'Patch Q', value: q.toFixed(1) },
          ]} />
        </div>
      )}
      controls={(
        <>
          <SegmentedControl label="Feed" value={feed} onChange={setFeed} options={[{ value: 'single', label: 'Direct feed' }, { value: 'dual', label: 'Dual resonance' }]} />
          <RangeControl label="Substrate thickness" value={height} min={0.5} max={4} step={0.1} unit=" mm" onChange={setHeight} hint="Thicker substrate → lower Q → wider dip." />
          <RangeControl label="Resistance at resonance" value={resistance} min={25} max={150} step={1} unit=" Ω" onChange={setResistance} hint="Set by the feed position. 50 Ω is a perfect match." />
          {feed === 'dual' && <RangeControl label="Feed reactance slope" value={feedSlope} min={0} max={900} step={10} unit=" Ω" onChange={setFeedSlope} hint="How strongly the feed’s own resonance acts (probe length, slot size)." />}
          {feed === 'dual' && <RangeControl label="Feed resonance" value={feedF0} min={8.5} max={10.5} step={0.05} unit=" GHz" onChange={setFeedF0} hint="Off-centre makes one dip deeper than the other." />}
        </>
      )}
      description="The patch is modelled as a resonant circuit seen at the feed. A second resonance in series, such as an L-probe or a slot, cancels the patch reactance on both sides of the centre and creates two matched frequencies instead of one."
      formula="BW% = (f_H − f_L) / f_c × 100"
      prompt="Switch to Dual resonance, set the thickness to 3 mm and the resistance to about 80 Ω, then tune the reactance slope until two dips merge into one band over 8.5–10.5 GHz."
      note={note}
    />
  );
};

export default BandwidthLab;
