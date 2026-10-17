import React, { useId } from 'react';
import { toSvgPath } from './communicationMath';

const Plot = ({
  series,
  title,
  xLabel = 'time →',
  yLabel = 'amplitude',
  range = { x: [0, 1], y: [-2, 2] },
  height = 250,
  description,
  children,
}) => {
  const titleId = useId();
  const width = 800;
  const plotHeight = height;
  const zeroY = plotHeight - ((0 - range.y[0]) / (range.y[1] - range.y[0])) * plotHeight;

  return (
    <div className="signal-plot">
      <div className="plot-heading">
        <span>{title}</span>
        <span className="plot-live"><i /> live signal</span>
      </div>
      <svg viewBox={`0 0 ${width} ${plotHeight}`} role="img" aria-labelledby={titleId} aria-describedby={description ? `${titleId}-description` : undefined} preserveAspectRatio="none">
        <title id={titleId}>{title}</title>
        {description && <desc id={`${titleId}-description`}>{description}</desc>}
        <defs>
          <pattern id={`grid-${titleId.replaceAll(':', '')}`} width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="1" />
          </pattern>
          {series.map((item, index) => (
            <filter key={item.label ?? index} id={`glow-${titleId.replaceAll(':', '')}-${index}`} x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          ))}
        </defs>
        <rect width={width} height={plotHeight} fill={`url(#grid-${titleId.replaceAll(':', '')})`} />
        <line x1="0" x2={width} y1={zeroY} y2={zeroY} stroke="rgba(255,255,255,.18)" strokeWidth="1" />
        {series.map((item, index) => (
          <path
            key={item.label ?? index}
            d={toSvgPath(item.points, width, plotHeight, range)}
            fill="none"
            stroke={item.color}
            strokeWidth={item.width ?? 2.5}
            strokeDasharray={item.dashed ? '8 8' : undefined}
            vectorEffect="non-scaling-stroke"
            filter={`url(#glow-${titleId.replaceAll(':', '')}-${index})`}
            opacity={item.opacity ?? 1}
          />
        ))}
        {children}
      </svg>
      <span className="plot-y-label">{yLabel}</span>
      <span className="plot-x-label">{xLabel}</span>
      <div className="plot-legend">
        {series.map((item) => item.label && (
          <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>
        ))}
      </div>
    </div>
  );
};

export default Plot;
