import React, { useMemo, useState } from 'react';
import Plot from './Plot';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from './LabControls';
import { amDetectedEnvelope, amEnvelopeState, amSignal, sampleWave } from './communicationMath';

const AmplitudeModulationLab = () => {
  const [messageFrequency, setMessageFrequency] = useState(1);
  const [carrierFrequency, setCarrierFrequency] = useState(10);
  const [modulationIndex, setModulationIndex] = useState(0.7);
  const [view, setView] = useState('wave');
  const envelope = amEnvelopeState(modulationIndex);

  const series = useMemo(() => {
    const message = sampleWave((t) => Math.cos(Math.PI * 2 * messageFrequency * t), { count: 260 });
    const carrier = sampleWave((t) => Math.cos(Math.PI * 2 * carrierFrequency * t), { count: 520 });
    const modulated = sampleWave((t) => amSignal(t, { messageFrequency, carrierFrequency, modulationIndex }), { count: 520 });
    const topEnvelope = sampleWave((t) => amDetectedEnvelope(t, { messageFrequency, modulationIndex }), { count: 260 });
    const bottomEnvelope = topEnvelope.map(([t, value]) => [t, -value]);
    return { message, carrier, modulated, topEnvelope, bottomEnvelope };
  }, [messageFrequency, carrierFrequency, modulationIndex]);

  const plotted = view === 'envelope'
    ? [
      { points: series.modulated, color: '#ff426f', label: 'AM wave', width: 1.6 },
      { points: series.topEnvelope, color: '#00f0ff', label: 'detected envelope', dashed: true },
      { points: series.bottomEnvelope, color: '#00f0ff', dashed: true },
    ]
    : [
      { points: series.message, color: '#00f0ff', label: 'message m(t)', width: 3 },
      { points: series.carrier, color: '#7b8290', label: 'carrier c(t)', opacity: 0.52, width: 1.2 },
      { points: series.modulated, color: '#ff426f', label: 'AM signal s(t)', width: 2 },
    ];

  return (
    <LabFrame
      title="The message becomes an envelope"
      status={<StatusPill tone={envelope.tone}>{envelope.label}</StatusPill>}
      stage={<Plot title={view === 'envelope' ? 'Envelope detector view' : 'Message × carrier'} series={plotted} range={{ x: [0, 1], y: [-2.6, 2.6] }} />}
      controls={(
        <>
          <SegmentedControl label="View" value={view} onChange={setView} options={[{ value: 'wave', label: 'All waves' }, { value: 'envelope', label: 'Detector' }]} />
          <RangeControl label="Message frequency" value={messageFrequency} min={0.5} max={3} step={0.5} unit=" Hz" onChange={setMessageFrequency} />
          <RangeControl label="Carrier frequency" value={carrierFrequency} min={6} max={18} step={1} unit=" Hz" onChange={setCarrierFrequency} />
          <RangeControl label="Modulation index" value={modulationIndex.toFixed(1)} min={0} max={1.5} step={0.1} onChange={setModulationIndex} hint="μ = 1 is the clean 100% limit." />
        </>
      )}
      description="AM stores the message in the carrier’s changing height. A simple envelope detector traces that outline, but it cannot follow folds created by over-modulation."
      formula="s(t) = [1 + μm(t)] cos(2πfct)"
      prompt="Move μ through 1.0, then switch to Detector. Above 1.0 the cyan outline folds upward and no longer matches the original message."
      note={modulationIndex > 1 ? 'The detector takes the envelope magnitude, folding negative sections upward and distorting the recovered message.' : `The carrier stays fast while the ${messageFrequency} Hz message controls its height.`}
    />
  );
};

export default AmplitudeModulationLab;
