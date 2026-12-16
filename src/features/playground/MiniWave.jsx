import React, { useMemo } from 'react';
import { evaluateSignalAst } from './evaluate.js';

// A tiny, dependency-free sketch of a signal over t ∈ [-1, 1]; used for icons and previews.
export default function MiniWave({ ast, color = 'var(--accent-cyan)', width = 44, height = 24, className = 'mini-wave', strokeWidth = 1.6 }) {
  const d = useMemo(() => {
    const count = 96;
    const values = Array.from({ length: count }, (_, i) => {
      const v = evaluateSignalAst(ast, -1 + (2 * i) / (count - 1));
      return Number.isFinite(v) ? v : 0;
    });
    const peak = Math.max(1e-6, ...values.map(Math.abs));
    const hasNegative = Math.min(...values) < -peak * 0.02;
    const pad = 2.5;
    return values.map((v, i) => {
      const y = hasNegative ? height / 2 - (v / peak) * (height / 2 - pad) : height - pad - (v / peak) * (height - 2 * pad);
      return `${i ? 'L' : 'M'}${((i / (count - 1)) * width).toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  }, [ast, width, height]);
  return (
    <svg className={className} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
