import React, { useMemo, useState } from 'react';
import Plot from './Plot';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from './LabControls';
import { angleSignal, carsonBandwidth, sampleWave } from './communicationMath';

const AngleModulationLab = () => {
  const [mode, setMode] = useState('fm');
  const [messageFrequency, setMessageFrequency] = useState(1);
  const [carrierFrequency, setCarrierFrequency] = useState(11);
  const [modulationIndex, setModulationIndex] = useState(2);
  const peakDeviation = modulationIndex * messageFrequency;
  const bandwidth = carsonBandwidth(peakDeviation, messageFrequency);
  const isWideband = modulationIndex >= 1;

  const series = useMemo(() => {
    const message = sampleWave((t) => Math.cos(Math.PI * 2 * messageFrequency * t), { count: 260 });
    const carrier = sampleWave(
      (t) => angleSignal(t, { mode, messageFrequency, carrierFrequency, modulationIndex }),
      { count: 620 },
    );
    return [
      { points: message, color: '#ffbf48', label: 'message m(t)', width: 3 },
      { points: carrier, color: '#00f0ff', label: mode.toUpperCase(), width: 1.8 },
    ];
  }, [mode, messageFrequency, carrierFrequency, modulationIndex]);

  return (
    <LabFrame
      title={mode === 'fm' ? 'Information changes wave spacing' : 'Information shifts wave position'}
      status={<StatusPill tone={isWideband ? 'warning' : 'cyan'}>{isWideband ? 'Wideband' : 'Narrowband'} {mode.toUpperCase()}</StatusPill>}
      stage={(
        <div className="angle-stage">
          <Plot title={`${mode.toUpperCase()} instantaneous waveform`} series={series} range={{ x: [0, 1], y: [-1.5, 1.5] }} />
          <div className="bandwidth-readout">
            <div><span>Peak deviation</span><strong>±{peakDeviation.toFixed(1)} Hz</strong></div>
            <div className="bandwidth-beam"><i style={{ width: `${Math.min(100, 18 + bandwidth * 3)}%` }} /></div>
            <div><span>Carson bandwidth</span><strong>{bandwidth.toFixed(1)} Hz</strong></div>
          </div>
          <div className="concept-rail">
            <article><span>01</span><strong>Generation</strong><small>A VCO turns message voltage into instantaneous frequency.</small></article>
            <article><span>02</span><strong>PLL tracking</strong><small>A feedback loop follows the carrier and exposes its changes.</small></article>
            <article><span>03</span><strong>Noise defense</strong><small>Pre-emphasis boosts fragile highs; de-emphasis restores balance.</small></article>
          </div>
        </div>
      )}
      controls={(
        <>
          <SegmentedControl label="Angle mode" value={mode} onChange={setMode} options={[{ value: 'fm', label: 'Frequency (FM)' }, { value: 'pm', label: 'Phase (PM)' }]} />
          <RangeControl label="Message frequency" value={messageFrequency} min={0.5} max={3} step={0.5} unit=" Hz" onChange={setMessageFrequency} />
          <RangeControl label="Carrier frequency" value={carrierFrequency} min={7} max={18} step={1} unit=" Hz" onChange={setCarrierFrequency} />
          <RangeControl label="Modulation index" value={modulationIndex.toFixed(1)} min={0.2} max={5} step={0.2} onChange={setModulationIndex} hint="β below 1 behaves like narrowband FM." />
        </>
      )}
      description={mode === 'fm'
        ? 'FM keeps amplitude constant. Positive message values squeeze cycles together; negative values spread them apart, so noise cannot easily imitate the information by changing amplitude.'
        : 'PM also keeps amplitude constant, but moves each carrier cycle forward or backward according to the message’s instantaneous value.'}
      formula={`B ≈ 2(Δf + fm) = ${bandwidth.toFixed(1)} Hz`}
      prompt="Raise β from 0.6 to 4.0. Watch the cycles bunch more strongly and the estimated transmission bandwidth expand."
      note={isWideband
        ? 'More deviation improves noise resilience, but it occupies more spectrum. A stronger nearby FM station can also trigger the capture effect.'
        : 'The sidebands remain close to the carrier, saving bandwidth but giving up some wideband FM noise advantage.'}
    />
  );
};

export default AngleModulationLab;
