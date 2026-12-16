import React from 'react';
import { patchDesign, patternCut, polarPath } from '../features/antenna/antennaMath';

const W = 480;
const path = (fn, { x0 = 40, x1 = 450, y, height, count = 400 }) => Array.from({ length: count }, (_, i) => {
  const u = i / (count - 1);
  return `${i ? 'L' : 'M'}${(x0 + u * (x1 - x0)).toFixed(1)} ${(y - fn(u) * height).toFixed(1)}`;
}).join(' ');

const message = (u) => Math.sin(2 * Math.PI * 1.5 * u);
const carrier = (u) => Math.cos(2 * Math.PI * 18 * u);
const envelope = (u) => (1 + 0.7 * message(u)) / 1.7;
const rows = [
  { label: 'message  m(t)', y: 70, d: path(message, { y: 70, height: 26 }), className: 'hf-message' },
  { label: 'carrier  c(t)', y: 170, d: path(carrier, { y: 170, height: 26 }), className: 'hf-carrier' },
  { label: 'AM signal  s(t) = [1 + μ·m(t)]·c(t)', y: 280, d: path((u) => envelope(u) * carrier(u), { y: 280, height: 44 }), className: 'hf-am' },
];
const envelopeTop = path(envelope, { y: 280, height: 44 });
const envelopeBottom = path((u) => -envelope(u), { y: 280, height: 44 });

export function CommunicationFigure() {
  return (
    <figure className="hero-figure glass-panel">
      <svg viewBox={`0 0 ${W} 340`} role="img" aria-label="A slow message wave and a fast carrier combine into an AM signal whose outline follows the message.">
        {rows.map((row) => (
          <g key={row.label}>
            <line x1="40" x2="450" y1={row.y} y2={row.y} className="hf-axis" />
            <text x="40" y={row.y - (row.className === 'hf-am' ? 56 : 36)} className="hf-label">{row.label}</text>
            <path d={row.d} className={row.className} />
          </g>
        ))}
        <path d={envelopeTop} className="hf-envelope" />
        <path d={envelopeBottom} className="hf-envelope" />
        <text x="240" y="118" className="hf-op">×</text>
        <text x="240" y="216" className="hf-op">=</text>
      </svg>
      <figcaption>The dashed outline of the AM signal is the message. Chapter 2 lets you break it.</figcaption>
    </figure>
  );
}

const patch = patchDesign({ frequencyGHz: 9.5, er: 3.5, height: 1.5 });
const pattern = patternCut('patch', 'E', {
  lengthWavelengths: patch.length / patch.lambda0, widthWavelengths: patch.width / patch.lambda0, er: 3.5, heightWavelengths: 1.5 / patch.lambda0,
});
const CX = 240;
const CY = 272;
const R = 200;
const lobe = polarPath(pattern, { cx: CX, cy: CY, radius: R, scale: 'db', floorDb: -30, close: true });

export function AntennaFigure() {
  return (
    <figure className="hero-figure glass-panel">
      <svg viewBox={`0 0 ${W} 340`} role="img" aria-label="Side view of a microstrip patch on a ground plane with its broadside radiation lobe drawn above it.">
        {[1, 2 / 3, 1 / 3].map((f) => <path key={f} d={`M${CX - R * f} ${CY} A ${R * f} ${R * f} 0 0 1 ${CX + R * f} ${CY}`} className="hf-ring" />)}
        <text x={CX + 6} y={CY - R - 6} className="hf-label">0 dB</text>
        <text x={CX + 6} y={CY - (2 * R) / 3 - 6} className="hf-label hf-muted">−10</text>
        <text x={CX + 6} y={CY - R / 3 - 6} className="hf-label hf-muted">−20</text>
        <path d={lobe} className="hf-lobe" />
        <rect x={CX - 150} y={CY + 6} width="300" height="10" className="hf-substrate" />
        <rect x={CX - 150} y={CY + 16} width="300" height="4" className="hf-ground" />
        <rect x={CX - 34} y={CY + 1} width="68" height="5" className="hf-patch" />
        <text x={CX - 150} y={CY + 40} className="hf-label">ground plane · ε<tspan baselineShift="sub" fontSize="9">r</tspan> 3.5 · 1.5 mm</text>
        <text x={CX + 150} y={CY + 40} textAnchor="end" className="hf-label">E-plane · 9.5 GHz</text>
      </svg>
      <figcaption>The real E-plane pattern of the worked-example patch: strongest straight up, fading to nothing along the ground.</figcaption>
    </figure>
  );
}
