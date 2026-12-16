import React from 'react';
import { arrayPattern, binomialTwoSection, dualTunedImpedance, patchDesign, patternCut, polarPath, quarterWaveImpedance, s11Sweep, transformerInputImpedance } from './antennaMath';
import { TUNING_START, runSimplex } from './tuningModel';
import { CrossSection } from './LineMatchLab';
import { ModeMap } from './CavityModesLab';
import { TransformerDrawing } from './FeedNetworkLab';
import { PolarizationFigure } from './PolarizationLab';
import { GoalMap } from './OptimizerLab';

const referencePatch = patchDesign({ frequencyGHz: 9.5, er: 3.5, height: 1.5 });
const patchParams = { lengthWavelengths: referencePatch.length / referencePatch.lambda0, widthWavelengths: referencePatch.width / referencePatch.lambda0, er: 3.5, heightWavelengths: 1.5 / referencePatch.lambda0 };

const Frame = ({ label, children }) => <svg className="lesson-svg ant-lesson" viewBox="0 0 640 300" role="img" aria-label={label}>{children}</svg>;

function Radiate({ label }) {
  return (
    <Frame label={label}>
      {[0, 1, 2, 3].map((index) => <circle key={index} cx="320" cy="150" r="34" className="ant-wavefront" style={{ animationDelay: `${index * -0.9}s` }} />)}
      {[60, 105, 150].map((radius) => <circle key={radius} cx="320" cy="150" r={radius} className="ant-polar-ring" />)}
      <line x1="320" x2="320" y1="118" y2="182" className="ant-lesson-wire" />
      <circle cx="320" cy="150" r="5" className="ant-feed-point" />
      <text x="332" y="124" className="ant-dim">current</text>
      <text x="486" y="154" className="ant-dim ant-dim-muted">far field →</text>
    </Frame>
  );
}

function Pattern({ visual }) {
  const source = visual.source ?? 'dipole';
  const params = source === 'dipole' ? { lengthWavelengths: visual.length ?? 0.5 } : patchParams;
  const samples = patternCut(source, 'E', params);
  return (
    <Frame label={visual.label}>
      {[125, 62].map((radius) => <circle key={radius} cx="320" cy="150" r={radius} className="ant-polar-ring" />)}
      <line x1="170" x2="470" y1="150" y2="150" className="ant-polar-spoke" /><line x1="320" x2="320" y1="14" y2="286" className="ant-polar-spoke" />
      <path d={polarPath(samples, { cx: 320, cy: 150, radius: 125, scale: 'linear', close: true })} className="ant-lesson-pattern" />
      {source === 'dipole' && <line x1="320" x2="320" y1={150 - 26 * Math.min(2, (visual.length ?? 0.5) * 2)} y2={150 + 26 * Math.min(2, (visual.length ?? 0.5) * 2)} className="ant-lesson-wire" />}
      {source === 'patch' && <><rect x="262" y="153" width="116" height="5" className="ant-metal" opacity=".6" /><rect x="294" y="145" width="52" height="6" className="ant-patch" /></>}
      {source === 'isotropic' && <circle cx="320" cy="150" r="5" className="ant-feed-point" />}
      <text x="328" y="24" className="ant-dim ant-dim-muted">{source === 'patch' ? 'broadside' : source === 'dipole' ? 'dipole axis' : ''}</text>
    </Frame>
  );
}

function StandingWave({ visual }) {
  const gamma = visual.gamma ?? 0;
  const samples = Array.from({ length: 161 }, (_, index) => {
    const d = (index / 160) * 3;
    const angle = d * Math.PI * 2;
    return { x: 600 - (index / 160) * 560, wave: Math.cos(angle + 0.8) + gamma * Math.cos(0.8 - angle), envelope: Math.hypot(1 + gamma * Math.cos(2 * angle), gamma * Math.sin(2 * angle)) };
  });
  const path = (pick) => samples.map((sample, index) => `${index ? 'L' : 'M'} ${sample.x.toFixed(1)} ${(150 - pick(sample) * 52).toFixed(1)}`).join(' ');
  return (
    <Frame label={visual.label}>
      <line x1="40" x2="600" y1="150" y2="150" className="lesson-axis" />
      <path className="lesson-envelope" d={path((sample) => sample.envelope)} />
      <path className="lesson-envelope" d={path((sample) => -sample.envelope)} />
      <path className="lesson-wave-primary" d={path((sample) => sample.wave)} />
      <rect x="600" y="112" width="12" height="76" className="ant-metal ant-metal-hot" />
      <text x="606" y="100" textAnchor="middle" className="ant-dim">load</text>
      <text x="44" y="100" className="ant-dim ant-dim-muted">source → </text>
      <text x="44" y="276" className="ant-dim ant-dim-muted">{gamma === 0 ? 'flat envelope: all power absorbed' : `envelope ripples: VSWR ${((1 + gamma) / (1 - gamma)).toFixed(1)}`}</text>
    </Frame>
  );
}

function ReflectionCurve({ label, points, range, ticks }) {
  const box = { x: 56, y: 22, width: 560, height: 226 };
  const sx = (frequency) => box.x + ((frequency - range.x[0]) / (range.x[1] - range.x[0])) * box.width;
  const sy = (db) => box.y + ((Math.max(range.y, Math.min(0, db))) / range.y) * box.height;
  const curve = points.map(([frequency, db], index) => `${index ? 'L' : 'M'} ${sx(frequency).toFixed(1)} ${sy(db).toFixed(1)}`).join(' ');
  const limit = sy(-10);
  return (
    <Frame label={label}>
      <rect x={box.x} y={box.y} width={box.width} height={box.height} className="ant-lesson-box" />
      <path d={`${curve} L ${sx(range.x[1])} ${limit} L ${sx(range.x[0])} ${limit} Z`} className="ant-lesson-band" clipPath="url(#ant-below-limit)" />
      <defs><clipPath id="ant-below-limit"><rect x={box.x} y={limit} width={box.width} height={box.y + box.height - limit} /></clipPath></defs>
      <line x1={box.x} x2={box.x + box.width} y1={limit} y2={limit} className="lesson-envelope" />
      <path d={curve} className="lesson-wave-secondary ant-lesson-curve" />
      <text x={box.x + box.width - 4} y={limit - 7} textAnchor="end" className="ant-dim ant-dim-amber">−10 dB</text>
      {ticks.map((tick) => <text key={tick} x={sx(tick)} y={box.y + box.height + 18} textAnchor="middle" className="ant-dim ant-dim-muted">{tick}</text>)}
      <text x={box.x + box.width} y={box.y + box.height + 36} textAnchor="end" className="ant-dim ant-dim-muted">frequency (GHz)</text>
      <text x={box.x - 8} y={box.y + 5} textAnchor="end" className="ant-dim ant-dim-muted">0</text>
      <text x={box.x - 8} y={box.y + box.height + 3} textAnchor="end" className="ant-dim ant-dim-muted">{range.y}</text>
      <text x="16" y={box.y + box.height / 2} textAnchor="middle" transform={`rotate(-90 16 ${box.y + box.height / 2})`} className="ant-dim ant-dim-muted">S11 (dB)</text>
    </Frame>
  );
}

function PatchSketch({ visual }) {
  const width = visual.wide ? 300 : 190;
  const length = 130;
  const x = 320 - width / 2;
  const top = 62;
  const bottom = top + length;
  const depth = (visual.inset ?? 0) * length;
  return (
    <Frame label={visual.label}>
      {visual.fringe && <rect x={x} y={top - 16} width={width} height={length + 32} className="ant-fringe" />}
      <path d={`M ${x} ${top} H ${x + width} V ${bottom} H 334 V ${bottom - depth} H 306 V ${bottom} H ${x} Z`} className="ant-patch" />
      <rect x="314" y={bottom - depth} width="12" height={depth + 58} className="ant-metal ant-metal-hot" />
      <circle cx="320" cy={bottom - depth} r="5" className="ant-feed-point" />
      <line x1={x + width + 18} x2={x + width + 18} y1={top} y2={bottom} className="ant-dim-line" />
      <text x={x + width + 26} y={top + length / 2 + 4} className="ant-dim">L ≈ λg / 2</text>
      <line x1={x} x2={x + width} y1={top - 26} y2={top - 26} className="ant-dim-line" />
      <text x="320" y={top - 32} textAnchor="middle" className="ant-dim">W</text>
      {visual.fringe && <text x={x - 10} y={top - 4} textAnchor="end" className="ant-dim ant-dim-muted">ΔL</text>}
      {visual.inset && <text x={x - 10} y={bottom - depth / 2 + 4} textAnchor="end" className="ant-dim">inset → 50 Ω</text>}
    </Frame>
  );
}

function ArraySketch({ visual }) {
  const elements = visual.elements ?? 2;
  const samples = arrayPattern({ elements, spacingWavelengths: visual.spacing ?? 0.5, steerRad: ((visual.steer ?? 0) * Math.PI) / 180 });
  const gap = Math.min(70, 300 / elements);
  const first = 320 - ((elements - 1) * gap) / 2;
  return (
    <Frame label={visual.label}>
      {[200, 133, 67].map((radius) => <path key={radius} d={`M ${320 - radius} 250 A ${radius} ${radius} 0 0 1 ${320 + radius} 250`} className="ant-polar-ring" />)}
      <line x1="320" x2="320" y1="250" y2="46" className="ant-polar-spoke" />
      <path d={polarPath(samples, { cx: 320, cy: 250, radius: 200, scale: 'db', floorDb: -30 })} className="ant-lesson-pattern" />
      <rect x="110" y="258" width="420" height="4" className="ant-metal" opacity=".5" />
      {Array.from({ length: elements }, (_, index) => <rect key={index} x={first + index * gap - 13} y="248" width="26" height="8" className="ant-patch" />)}
      <text x="328" y="42" className="ant-dim ant-dim-muted">broadside</text>
    </Frame>
  );
}

function transformerSections(load, count) {
  if (count === 0) return [];
  return count === 1 ? [quarterWaveImpedance(50, load)] : binomialTwoSection(50, load);
}

export function AntennaLessonVisual({ visual }) {
  switch (visual.kind) {
    case 'ant-radiate': return <Radiate label={visual.label} />;
    case 'ant-pattern': return <Pattern visual={visual} />;
    case 'ant-microstrip': return <CrossSection width={(visual.ratio ?? 2.3) * 1.5} height={1.5} er={3.5} />;
    case 'ant-line': return <StandingWave visual={visual} />;
    case 'ant-s11': return (
      <ReflectionCurve label={visual.label} range={{ x: [7.5, 11.5], y: -40 }} ticks={[8, 9, 10, 11]}
        points={s11Sweep((frequency) => dualTunedImpedance(frequency, { f0: 9.5, q: visual.q ?? 14, resistance: visual.resistance ?? 50, feedF0: visual.feedF0 ?? 9.5, feedSlope: visual.slope ?? 0 }), { start: 7.5, end: 11.5, count: 241 })} />
    );
    case 'ant-qwt-s11': return (
      <ReflectionCurve label={visual.label} range={{ x: [6, 13], y: -50 }} ticks={[6, 8, 10, 12]}
        points={s11Sweep((frequency) => transformerInputImpedance(frequency, { load: visual.load ?? 25, sections: transformerSections(visual.load ?? 25, visual.sections ?? 1), f0: 9.5 }), { start: 6, end: 13, count: 241 })} />
    );
    case 'ant-patch': return <PatchSketch visual={visual} />;
    case 'ant-mode': return <ModeMap m={visual.m} n={visual.n} ratio={2} view={visual.currents ? 'current' : 'field'} feedV={visual.feed ? 0.5 : null} pinV={visual.pin ? 0.5 : null} label={visual.label} />;
    case 'ant-transformer': return <TransformerDrawing load={visual.load ?? 25} sections={transformerSections(visual.load ?? 25, visual.sections ?? 1)} />;
    case 'ant-array': return <ArraySketch visual={visual} />;
    case 'ant-ellipse': {
      const element = { ax: 1, ay: visual.ay ?? 0, phaseDeg: visual.phase ?? 0 };
      return <PolarizationFigure wave={visual.mirrored ? { ...element, ay: 0 } : element} ghost={visual.mirrored ? element : null} label={visual.label} />;
    }
    case 'ant-search': {
      if (visual.mode === 'map') return <GoalMap label={visual.label} />;
      if (visual.mode === 'sweep') return <GoalMap label={visual.label} point={TUNING_START} sweep />;
      const run = runSimplex(TUNING_START, visual.steps ?? 3);
      return <GoalMap label={visual.label} point={run.best.x} trail={run.trail} />;
    }
    default: return null;
  }
}
