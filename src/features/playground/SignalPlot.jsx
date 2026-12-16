import React, { useId } from 'react';
import { toSvgPath } from '../communication/communicationMath.js';
import { ticks } from './plotScale.js';

const WIDTH = 800;

const fmt = (value) => (Math.abs(value) >= 100 ? value.toFixed(0) : Number(value.toFixed(2)).toString());

export default function SignalPlot({ title, caption, series, xRange, yRange, height = 170, xUnit = 's', yLabel = 'amplitude', tone = 'cyan' }) {
  const id = useId().replaceAll(':', '');
  const [x0, x1] = xRange;
  const [y0, y1] = yRange;
  const toX = (x) => ((x - x0) / (x1 - x0 || 1)) * WIDTH;
  const toY = (y) => height - ((y - y0) / (y1 - y0 || 1)) * height;
  const xTicks = ticks(xRange, 6);
  const yTicks = ticks(yRange, 4);
  const zero = y0 < 0 && y1 > 0 ? toY(0) : null;

  return (
    <figure className={`pg-plot tone-${tone}`} aria-labelledby={`${id}-t`}>
      <figcaption>
        <strong id={`${id}-t`}>{title}</strong>
        <span className="pg-plot-legend">
          {series.filter((item) => item.label).map((item) => (
            <span key={item.label}><i style={{ background: item.color, opacity: item.opacity ?? 1 }} className={item.dashed ? 'is-dashed' : ''} />{item.label}</span>
          ))}
        </span>
      </figcaption>
      <div className="pg-plot-frame">
        <span className="pg-plot-ylabel" aria-hidden="true">{yLabel}</span>
        <div className="pg-plot-yticks" aria-hidden="true">
          {yTicks.map((value) => <span key={value} style={{ top: `${(toY(value) / height) * 100}%` }}>{fmt(value)}</span>)}
        </div>
        <div className="pg-plot-canvas">
          <svg viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="none" role="img" aria-label={`${title}. ${caption ?? ''}`}>
            {xTicks.map((value) => <line key={`x${value}`} x1={toX(value)} x2={toX(value)} y1="0" y2={height} className="pg-grid" vectorEffect="non-scaling-stroke" />)}
            {yTicks.map((value) => <line key={`y${value}`} x1="0" x2={WIDTH} y1={toY(value)} y2={toY(value)} className="pg-grid" vectorEffect="non-scaling-stroke" />)}
            {zero !== null && <line x1="0" x2={WIDTH} y1={zero} y2={zero} className="pg-axis" vectorEffect="non-scaling-stroke" />}
            {series.map((item, index) => item.markers ? (
              <g key={item.label ?? index} stroke={item.color} fill={item.color} opacity={item.opacity ?? 1}>
                {item.points.filter(([x, y]) => Number.isFinite(y) && x >= x0 && x <= x1).map(([x, y], pointIndex) => (
                  <g key={pointIndex}>
                    <line x1={toX(x)} x2={toX(x)} y1={zero ?? height} y2={toY(y)} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
                    <circle cx={toX(x)} cy={toY(y)} r="3.5" vectorEffect="non-scaling-stroke" />
                  </g>
                ))}
              </g>
            ) : (
              <path
                key={item.label ?? index}
                d={toSvgPath(item.points, WIDTH, height, { x: xRange, y: yRange })}
                fill="none"
                stroke={item.color}
                strokeWidth={item.width ?? 2.2}
                strokeDasharray={item.dashed ? '6 6' : undefined}
                strokeLinejoin="round"
                opacity={item.opacity ?? 1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <div className="pg-plot-xticks" aria-hidden="true">
            {xTicks.map((value, index) => {
              const left = (toX(value) / WIDTH) * 100;
              const edge = left < 4 ? 'is-start' : left > 96 ? 'is-end' : '';
              return <span key={value} className={edge} style={{ left: `${left}%` }}>{fmt(value)}{index === xTicks.length - 1 ? ` ${xUnit}` : ''}</span>;
            })}
          </div>
        </div>
      </div>
      {caption && <p className="pg-plot-caption">{caption}</p>}
    </figure>
  );
}
