import React, { useState } from 'react';
import { LabFrame, RangeControl, StatusPill } from './LabControls';

const blocks = [
  ['Source', 'm(t)', 'an idea becomes a signal'],
  ['Transmitter', 's(t)', 'shape it for the channel'],
  ['Channel', '+ n(t)', 'distance adds uncertainty'],
  ['Receiver', 'm̂(t)', 'separate message from noise'],
  ['Destination', 'idea', 'meaning is restored'],
];

const CommunicationSystemLab = () => {
  const [noise, setNoise] = useState(18);
  const quality = Math.max(0, 100 - noise);
  const tone = quality > 70 ? 'success' : quality > 40 ? 'warning' : 'danger';

  return (
    <LabFrame
      title="A message crossing a real channel"
      status={<StatusPill tone={tone}>{quality}% recovered</StatusPill>}
      stage={(
        <div className="system-visual" style={{ '--noise': noise }}>
          <div className="system-flow-line"><i /><i /><i /></div>
          {blocks.map(([name, symbol, detail], index) => (
            <React.Fragment key={name}>
              <div className={`system-block ${name === 'Channel' ? 'is-noisy' : ''}`}>
                <span>{symbol}</span><strong>{name}</strong><small>{detail}</small>
                {name === 'Channel' && <div className="noise-specks" aria-hidden="true">× · × · · ×</div>}
              </div>
              {index < blocks.length - 1 && <span className="system-arrow" aria-hidden="true">→</span>}
            </React.Fragment>
          ))}
          <div className="quality-meter"><span>Recovered message quality</span><div><i style={{ width: `${quality}%` }} /></div></div>
        </div>
      )}
      controls={(
        <RangeControl label="Channel noise" value={noise} min={0} max={80} step={1} unit="%" onChange={setNoise} hint="Higher noise makes the receiver less certain." />
      )}
      description="Communication is not just sending a waveform. The transmitter adapts information to a medium; the receiver reverses that decision while rejecting everything the channel added."
      formula="r(t) = s(t) + n(t)"
      prompt="Push channel noise above 60%. Notice that the message still arrives, but confidence collapses—this is why receiver design matters."
      note={`At ${noise}% channel noise, the receiver retains about ${quality}% of the message quality.`}
    />
  );
};

export default CommunicationSystemLab;
