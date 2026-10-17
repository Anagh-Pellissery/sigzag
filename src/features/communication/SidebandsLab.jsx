import React, { useMemo, useState } from 'react';
import Plot from './Plot';
import { LabFrame, RangeControl, SegmentedControl, StatusPill } from './LabControls';
import { amSignal, sampleWave, sidebandProfile } from './communicationMath';

const modeInfo = {
  am: { label: 'AM', description: 'Carrier plus two sidebands. Easy detection, but much of the power carries no information.', detector: 'Envelope detector works.' },
  dsb: { label: 'DSB-SC', description: 'The carrier is suppressed, so both sidebands carry the message more efficiently.', detector: 'Needs a synchronized carrier.' },
  ssb: { label: 'SSB', description: 'One sideband is enough: half the DSB bandwidth carries the same information.', detector: 'Coherent detection restores the message.' },
  vsb: { label: 'VSB', description: 'One full sideband plus a small vestige makes sharp filters practical—ideal for video.', detector: 'A shaped filter preserves low frequencies.' },
  qam: { label: 'QAM', description: 'Two independent messages ride cosine and sine carriers in the same band.', detector: 'A Costas loop keeps phase aligned.' },
};

const SidebandsLab = () => {
  const [mode, setMode] = useState('am');
  const [carrierFrequency, setCarrierFrequency] = useState(10);
  const [messageFrequency, setMessageFrequency] = useState(2);
  const profile = sidebandProfile(mode, carrierFrequency, messageFrequency);
  const info = modeInfo[mode];

  const waveform = useMemo(() => sampleWave((t) => {
    const message = Math.cos(Math.PI * 2 * messageFrequency * t);
    const quadrature = Math.sin(Math.PI * 2 * messageFrequency * 1.5 * t);
    if (mode === 'am') return amSignal(t, { messageFrequency, carrierFrequency, modulationIndex: 0.8 });
    if (mode === 'qam') return message * Math.cos(Math.PI * 2 * carrierFrequency * t) + quadrature * Math.sin(Math.PI * 2 * carrierFrequency * t);
    if (mode === 'ssb') return Math.cos(Math.PI * 2 * (carrierFrequency + messageFrequency) * t);
    if (mode === 'vsb') return Math.cos(Math.PI * 2 * (carrierFrequency + messageFrequency) * t) + 0.35 * Math.cos(Math.PI * 2 * (carrierFrequency - messageFrequency * 0.25) * t);
    return message * Math.cos(Math.PI * 2 * carrierFrequency * t);
  }, { count: 520 }), [mode, carrierFrequency, messageFrequency]);

  return (
    <LabFrame
      title="Choose what crosses the channel"
      status={<StatusPill tone="violet">{profile.bandwidth} Hz bandwidth</StatusPill>}
      stage={(
        <div className="sideband-stage">
          <Plot title={`${info.label} time-domain signal`} series={[{ points: waveform, color: '#9b7bff', label: info.label }]} range={{ x: [0, 1], y: [-2.2, 2.2] }} height={190} />
          <div className="spectrum-panel" role="img" aria-label={`${info.label} frequency spectrum`}>
            <div className="spectrum-axis"><span>0</span><span>frequency →</span></div>
            {profile.frequencies.map((frequency, index) => (
              <div
                className="spectrum-line"
                key={`${frequency}-${index}`}
                style={{ left: `${12 + (frequency / 20) * 76}%`, height: `${35 + profile.amplitudes[index] * 90}px` }}
              >
                <span>{frequency.toFixed(1)} Hz</span>
              </div>
            ))}
            <div className="bandwidth-bracket"><i /><span>BW = {profile.bandwidth} Hz</span><i /></div>
          </div>
        </div>
      )}
      controls={(
        <>
          <SegmentedControl label="Transmission mode" value={mode} onChange={setMode} options={Object.entries(modeInfo).map(([value, item]) => ({ value, label: item.label }))} />
          <RangeControl label="Carrier frequency" value={carrierFrequency} min={8} max={14} step={1} unit=" Hz" onChange={setCarrierFrequency} />
          <RangeControl label="Message bandwidth" value={messageFrequency} min={1} max={4} step={0.5} unit=" Hz" onChange={setMessageFrequency} />
        </>
      )}
      description={info.description}
      formula={`BW = ${profile.bandwidth} Hz · ${profile.carrierVisible ? 'carrier transmitted' : 'carrier suppressed'}`}
      prompt="Move between DSB-SC and SSB. The message survives even when one mirrored sideband disappears—that is the bandwidth-saving insight."
      note={info.detector}
    />
  );
};

export default SidebandsLab;
