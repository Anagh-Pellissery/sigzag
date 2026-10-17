import React, { useMemo, useState } from 'react';
import Plot from './Plot';
import { LabFrame, RangeControl, StatusPill } from './LabControls';
import {
  aliasedFrequency,
  estimatedQuantizationSnr,
  quantize,
  sampleWave,
  samplingState,
} from './communicationMath';

const plotWidth = 800;
const plotHeight = 260;
const sampleY = (value) => plotHeight - ((value + 1.5) / 3) * plotHeight;

const SamplingNoiseLab = () => {
  const [signalFrequency, setSignalFrequency] = useState(4);
  const [samplingRate, setSamplingRate] = useState(12);
  const [bits, setBits] = useState(4);
  const [noise, setNoise] = useState(0.08);
  const state = samplingState(signalFrequency, samplingRate);
  const visibleFrequency = aliasedFrequency(signalFrequency, samplingRate);
  const levels = 2 ** bits;
  const snr = estimatedQuantizationSnr(bits);

  const data = useMemo(() => {
    const clean = (t) => Math.sin(Math.PI * 2 * signalFrequency * t);
    const noisy = (t) => clean(t) + noise * (0.65 * Math.sin(Math.PI * 2 * 37 * t) + 0.35 * Math.cos(Math.PI * 2 * 23 * t));
    const continuous = sampleWave(noisy, { count: 520 });
    const sampleCount = Math.max(2, Math.floor(samplingRate) + 1);
    const samples = sampleWave((t) => quantize(noisy(t), bits), { count: sampleCount });
    return { continuous, samples };
  }, [signalFrequency, samplingRate, bits, noise]);

  return (
    <LabFrame
      title="From a smooth wave to a stream of numbers"
      status={<StatusPill tone={state.tone}>{state.label}</StatusPill>}
      stage={(
        <div className="sampling-stage">
          <Plot
            title="Sampling and quantization"
            series={[
              { points: data.continuous, color: '#4f5963', label: 'noisy analog input', width: 1.5 },
              { points: data.samples, color: '#3bf3a1', label: 'quantized reconstruction', width: 2.4 },
            ]}
            range={{ x: [0, 1], y: [-1.5, 1.5] }}
            height={plotHeight}
          >
            {data.samples.map(([time, value], index) => {
              const x = time * plotWidth;
              const y = sampleY(value);
              return (
                <g key={`${time}-${index}`}>
                  <line x1={x} x2={x} y1={plotHeight / 2} y2={y} stroke="#00f0ff" strokeWidth="1" opacity=".5" />
                  <circle cx={x} cy={y} r="4" fill="#050505" stroke="#00f0ff" strokeWidth="2" />
                </g>
              );
            })}
          </Plot>
          <div className="digitizer-flow">
            {[
              ['Sample', `${samplingRate} samples/s`],
              ['Quantize', `${levels} levels`],
              ['Encode', `${bits} bits/sample`],
              ['Regenerate', `${snr} dB ideal SNR`],
            ].map(([name, detail], index, items) => (
              <React.Fragment key={name}>
                <div><span>0{index + 1}</span><strong>{name}</strong><small>{detail}</small></div>
                {index < items.length - 1 && <i>→</i>}
              </React.Fragment>
            ))}
          </div>
          <div className="concept-rail sampling-concepts">
            <article><span>PAM / TDM</span><strong>Share time</strong><small>Pulse heights carry samples; time slots let sources take turns.</small></article>
            <article><span>PPM</span><strong>Move the pulse</strong><small>Information shifts pulse position instead of its height.</small></article>
            <article><span>Δ / DPCM</span><strong>Send change</strong><small>Predict the next sample and encode only the difference.</small></article>
          </div>
        </div>
      )}
      controls={(
        <>
          <RangeControl label="Signal frequency" value={signalFrequency} min={1} max={8} step={1} unit=" Hz" onChange={setSignalFrequency} />
          <RangeControl label="Sampling rate" value={samplingRate} min={4} max={24} step={1} unit=" /s" onChange={setSamplingRate} hint={`The theoretical boundary is ${signalFrequency * 2}/s; sample above it to avoid phase ambiguity.`} />
          <RangeControl label="Bit depth" value={bits} min={2} max={8} step={1} unit=" bits" onChange={setBits} />
          <RangeControl label="Analog noise" value={noise.toFixed(2)} min={0} max={0.5} step={0.02} onChange={setNoise} />
        </>
      )}
      description="Sampling chooses when to measure; quantization chooses the nearest allowed height; encoding turns that level into bits. Each choice loses a different kind of information."
      formula={`fs ${state.id === 'aliasing' ? '<' : state.id === 'edge' ? '=' : '>'} 2fm · ${levels} levels · SNRq ≈ ${snr} dB`}
      prompt="Set the signal to 7 Hz and sampling to 10/s. The samples now trace a false 3 Hz wave—that visible lie is aliasing."
      note={state.id === 'aliasing'
        ? `The ${signalFrequency} Hz input masquerades as ${visibleFrequency.toFixed(1)} Hz. No reconstruction filter can know the original after sampling.`
        : state.phaseSensitive
          ? `Exactly 2fm is a fragile boundary: this phase lands every sample on a zero crossing. Sampling above ${signalFrequency * 2}/s removes that ambiguity.`
          : `${samplingRate} samples/s can represent this ${signalFrequency} Hz signal. More bits reduce the staircase without changing the sampling times.`}
    />
  );
};

export default SamplingNoiseLab;
