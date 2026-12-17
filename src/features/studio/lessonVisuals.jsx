import React from 'react';
import { lessonSignalSamples } from './lessonMath.js';
import { AntennaLessonVisual } from '../antenna/antennaLessonVisuals.jsx';

const wavePath = (frequency = 2, amplitude = 1, phase = 0, square = false) => Array.from({ length: 321 }, (_, index) => {
  const x = (index / 320) * 640;
  const angle = (index / 320) * Math.PI * 4 * frequency + phase;
  const raw = square ? Math.sign(Math.sin(angle)) : Math.sin(angle);
  const y = 150 - raw * 70 * amplitude;
  return `${index ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`;
}).join(' ');

const samplesPath = (samples, valueIndex = 1, scale = 65) => samples.map((sample, index) => {
  const x = sample[0] * 640;
  const y = 150 - sample[valueIndex] * scale;
  return `${index ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`;
}).join(' ');

// Convolution lesson: x(τ) is a unit pulse on [−0.5, 0.5]; h is a ramp h(u) = 1 − u on [0, 1], so flipping it is visible.
// The kernel h(t − τ) slides from t0 to t1 during the scene while y(t) = ∫ x(τ)h(t − τ)dτ is traced below.
const CONV = { tauMin: -2.2, tauMax: 2.2, cx: 320, unit: 130, top: 128, topScale: 72, bottom: 268, bottomScale: 62 };
const cx = (tau) => CONV.cx + tau * CONV.unit;
const convOutput = (t) => {
  const a = Math.max(-0.5, t - 1);
  const b = Math.min(0.5, t);
  return b <= a ? 0 : (1 - t) * (b - a) + (b * b - a * a) / 2;
};
const CONV_PEAK = Math.max(...Array.from({ length: 321 }, (_, i) => convOutput(-1.6 + (3.2 * i) / 320)));

function ConvolutionLesson({ visual, progress }) {
  const t = (visual.t0 ?? 0) + ((visual.t1 ?? visual.t0 ?? 0) - (visual.t0 ?? 0)) * progress;
  const ty = (v) => CONV.top - v * CONV.topScale;
  const pulse = `M${cx(CONV.tauMin)} ${ty(0)} L${cx(-0.5)} ${ty(0)} L${cx(-0.5)} ${ty(1)} L${cx(0.5)} ${ty(1)} L${cx(0.5)} ${ty(0)} L${cx(CONV.tauMax)} ${ty(0)}`;
  const kernel = `M${cx(t - 1)} ${ty(0)} L${cx(t)} ${ty(1)} L${cx(t)} ${ty(0)}`;
  const ghost = `M${cx(0)} ${ty(0)} L${cx(0)} ${ty(1)} L${cx(1)} ${ty(0)}`;
  const a = Math.max(-0.5, t - 1);
  const b = Math.min(0.5, t);
  const product = b > a ? `M${cx(a)} ${ty(0)} L${cx(a)} ${ty(1 - t + a)} L${cx(b)} ${ty(1 - t + b)} L${cx(b)} ${ty(0)} Z` : '';
  const by = (v) => CONV.bottom - (v / CONV_PEAK) * CONV.bottomScale;
  const traced = Array.from({ length: 121 }, (_, i) => -1.6 + ((t + 1.6) * i) / 120);
  const output = t > -1.6 ? traced.map((s, i) => `${i ? 'L' : 'M'}${cx(s).toFixed(1)} ${by(convOutput(s)).toFixed(1)}`).join(' ') : '';
  return (
    <svg className="lesson-svg lesson-convolve" viewBox="0 0 640 300" role="img" aria-label={`${visual.label}: the flipped kernel h(t − τ) at t = ${t.toFixed(2)} overlaps the input, and the overlap area becomes y(t).`}>
      <line x1="20" x2="620" y1={ty(0)} y2={ty(0)} className="lesson-axis" />
      <line x1="20" x2="620" y1={CONV.bottom} y2={CONV.bottom} className="lesson-axis" />
      <line x1={cx(t)} x2={cx(t)} y1="40" y2={CONV.bottom} className="conv-t-line" />
      {visual.ghost && <><path d={ghost} className="conv-ghost" /><text x={cx(1) + 6} y={ty(0.15)} className="conv-ghost-label">h(τ) before flipping</text></>}
      {product && <path d={product} className="conv-product" />}
      <path d={pulse} className="lesson-wave-primary" />
      <path d={kernel} className="conv-kernel" />
      {output && <path d={output} className="conv-output" />}
      <circle cx={cx(t)} cy={by(convOutput(t))} r="5" className="conv-dot" />
      <text x={cx(-0.5) - 8} y={ty(1.12)} textAnchor="end" className="conv-label conv-label-x">x(τ)</text>
      <text x={cx(t) + 7} y={ty(0.5)} className="conv-label conv-label-h">h(t − τ)</text>
      <text x="28" y={CONV.bottom - 70} className="conv-label conv-label-y">y(t) = area of the overlap</text>
      <text x={cx(t) + 6} y={CONV.bottom + 18} className="conv-label">t = {t.toFixed(2)}</text>
    </svg>
  );
}

function Grid() {
  return <><path d="M0 75H640M0 150H640M0 225H640" className="lesson-grid-line" /><path d="M80 0V300M160 0V300M240 0V300M320 0V300M400 0V300M480 0V300M560 0V300" className="lesson-grid-line" /></>;
}

export function LessonVisual({ visual, progress = 0 }) {
  const kind = visual.kind;
  if (kind === 'convolve') return <ConvolutionLesson visual={visual} progress={progress} />;
  if (kind.startsWith('ant-')) return <AntennaLessonVisual visual={visual} />;
  if (kind === 'blocks') {
    const names = ['Source', 'Transmit', 'Channel', 'Receive', 'Meaning'];
    return <div className="lesson-block-chain">{names.map((name, index) => <React.Fragment key={name}><div className={index === visual.active ? 'is-active' : ''}><span>0{index + 1}</span><strong>{name}</strong></div>{index < names.length - 1 && <i>→</i>}</React.Fragment>)}</div>;
  }
  if (kind === 'bits') return <div className="lesson-bits"><span>ANALOG</span><strong>{visual.value}</strong><small>binary pulse-code words</small></div>;

  const peaks = visual.peaks ?? [];
  const points = visual.points ?? [];
  return (
    <svg className={`lesson-svg lesson-${kind}`} viewBox="0 0 640 300" role="img" aria-label={visual.label}>
      <Grid />
      {(kind === 'wave' || kind === 'dual-wave' || kind === 'decay') && (
        <>
          <path className="lesson-wave-primary" d={kind === 'decay' ? samplesPath(lessonSignalSamples(visual)) : wavePath(visual.frequency ?? 2, 1, visual.phase ?? 0, visual.square)} />
          {visual.secondary && <path className="lesson-wave-secondary" d={wavePath(Math.max(1, (visual.frequency ?? 1) / 3), .55, .8)} />}
          {kind === 'dual-wave' && <path className="lesson-wave-secondary" d={wavePath(visual.carrier ?? 7, .38, .2)} />}
          {visual.envelope && <><path className="lesson-envelope" d={wavePath(.5, visual.over ? 1.15 : .75)} /><path className="lesson-envelope" d={wavePath(.5, visual.over ? -1.15 : -.75)} /></>}
        </>
      )}
      {kind === 'am' && (() => {
        const samples = lessonSignalSamples(visual, 241);
        const envelope = samplesPath(samples, 2);
        const lowerEnvelope = samplesPath(samples.map(([u, y, value]) => [u, y, -value]), 2);
        return <><path className="lesson-wave-primary" d={samplesPath(samples)} /><path className="lesson-envelope" d={envelope} /><path className="lesson-envelope" d={lowerEnvelope} /></>;
      })()}
      {kind === 'fourierSum' && <path className="lesson-wave-primary" d={samplesPath(lessonSignalSamples(visual, 401))} />}
      {kind === 'overlap' && <>
        <path className="lesson-wave-primary" d={wavePath(1, .8)} />
        <g transform={`translate(${(visual.phase ?? 0) * 240 - 80} 0)`}><path className="lesson-wave-secondary" d={wavePath(1, .8, Math.PI)} /></g>
        <rect x={200 + (visual.phase ?? 0) * 80} y="85" width="115" height="130" className="lesson-overlap" />
      </>}
      {kind === 'spectrum' && peaks.map((peak, index) => {
        const x = 50 + (peak / Math.max(...peaks, 1)) * 530;
        const height = 80 + (index % 2) * 55;
        return <g key={`${peak}-${index}`}><line x1={x} x2={x} y1={250} y2={250 - height} className="lesson-spectrum-line" /><circle cx={x} cy={250 - height} r="5" className="lesson-spectrum-dot" /><text x={x} y="275" textAnchor="middle">{peak}</text></g>;
      })}
      {(kind === 'orbit' || kind === 'plane') && <>
        <circle cx="320" cy="150" r="105" className="lesson-orbit" />
        <line x1="80" x2="560" y1="150" y2="150" className="lesson-axis" /><line x1="320" x2="320" y1="25" y2="275" className="lesson-axis" />
        {kind === 'orbit' && <circle cx={320 + Math.cos((visual.phase ?? .2) * Math.PI * 2) * 105} cy={150 + Math.sin((visual.phase ?? .2) * Math.PI * 2) * 105} r="10" className="lesson-orbit-dot" />}
        {points.map(([real, imaginary], index) => <g key={index} transform={`translate(${320 + real * 180} ${150 - imaginary * 180})`} className="lesson-pole"><line x1="-7" y1="-7" x2="7" y2="7" /><line x1="7" y1="-7" x2="-7" y2="7" /></g>)}
      </>}
      {(kind === 'samples' || kind === 'steps') && Array.from({ length: visual.count ?? 8 }, (_, index) => {
        const x = 45 + index * (550 / Math.max(1, (visual.count ?? 8) - 1));
        const y = 150 - Math.sin(index * .85) * 78;
        return <g key={index}><line x1={x} x2={x} y1="250" y2={kind === 'steps' ? Math.round(y / 25) * 25 : y} className="lesson-sample-stem" /><circle cx={x} cy={kind === 'steps' ? Math.round(y / 25) * 25 : y} r="5" className="lesson-sample-dot" /></g>;
      })}
      {kind === 'harmonics' && Array.from({ length: visual.count ?? 4 }, (_, index) => <path key={index} className={index ? 'lesson-wave-secondary' : 'lesson-wave-primary'} opacity={1 - index * .12} d={wavePath(index * 2 + 1, 1 / (index * 2 + 1), index * .3)} />)}
      {kind === 'constellation' && [[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,y], index) => <circle key={index} cx={320 + x * 80} cy={150 + y * 80} r="9" className="lesson-orbit-dot" />)}
    </svg>
  );
}
