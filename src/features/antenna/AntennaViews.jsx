import React, { useId } from 'react';
import { toSvgPath } from '../communication/communicationMath';
import { polarPath } from './antennaMath';

const percent = (value, [min, max]) => ((value - min) / (max - min)) * 100;
const clampTo = (value, [min, max]) => Math.min(max, Math.max(min, value));

// A Cartesian plot with real axis ticks. Tick labels are HTML so they stay readable at any width.
export function AntennaPlot({ title, badge = 'live model', series, range, xTicks = [], yTicks = [], xUnit = '', yUnit = '', bands = [], thresholds = [], markers = [], height = 260, description }) {
  const titleId = useId();
  const width = 800;
  const drawn = series.map((item) => ({ ...item, points: item.points.map(([x, y]) => [x, Number.isFinite(y) ? clampTo(y, range.y) : y]) }));
  const yToSvg = (value) => height - (percent(clampTo(value, range.y), range.y) / 100) * height;
  const xToSvg = (value) => (percent(clampTo(value, range.x), range.x) / 100) * width;

  return (
    <div className="signal-plot ant-plot">
      <div className="plot-heading"><span>{title}</span><span className="plot-live"><i /> {badge}</span></div>
      <div className="ant-plot-frame">
        <div className="ant-plot-yticks" aria-hidden="true">
          {yTicks.map((tick) => <span key={tick} style={{ top: `${100 - percent(tick, range.y)}%` }}>{tick}</span>)}
          {yUnit && <em>{yUnit}</em>}
        </div>
        <div className="ant-plot-area" style={{ height }}>
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={titleId} aria-describedby={description ? `${titleId}-d` : undefined} preserveAspectRatio="none">
            <title id={titleId}>{title}</title>
            {description && <desc id={`${titleId}-d`}>{description}</desc>}
            {bands.map((band) => <rect key={band.label ?? `${band.from}-${band.to}`} x={xToSvg(band.from)} y="0" width={Math.max(0, xToSvg(band.to) - xToSvg(band.from))} height={height} fill={band.color} opacity={band.opacity ?? 0.1} />)}
            {yTicks.map((tick) => <line key={`y${tick}`} x1="0" x2={width} y1={yToSvg(tick)} y2={yToSvg(tick)} className="ant-plot-grid" />)}
            {xTicks.map((tick) => <line key={`x${tick}`} y1="0" y2={height} x1={xToSvg(tick)} x2={xToSvg(tick)} className="ant-plot-grid" />)}
            {thresholds.map((item) => <line key={item.label ?? item.value} x1="0" x2={width} y1={yToSvg(item.value)} y2={yToSvg(item.value)} stroke={item.color ?? '#ffbf48'} strokeWidth="1.4" strokeDasharray="7 6" vectorEffect="non-scaling-stroke" />)}
            {drawn.map((item, index) => (
              <path key={item.label ?? index} d={toSvgPath(item.points, width, height, range)} fill="none" stroke={item.color} strokeWidth={item.width ?? 2.4} strokeDasharray={item.dashed ? '7 6' : undefined} opacity={item.opacity ?? 1} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            ))}
          </svg>
          {markers.map((marker) => (
            <span key={marker.label} className="ant-plot-marker" style={{ left: `${percent(clampTo(marker.x, range.x), range.x)}%`, top: `${100 - percent(clampTo(marker.y, range.y), range.y)}%`, '--marker': marker.color ?? '#fff' }}>
              <i /><b>{marker.label}</b>
            </span>
          ))}
        </div>
        <div className="ant-plot-xticks" aria-hidden="true">
          {xTicks.map((tick) => <span key={tick} style={{ left: `${percent(tick, range.x)}%` }}>{tick}</span>)}
          {xUnit && <em>{xUnit}</em>}
        </div>
      </div>
      <div className="plot-legend">
        {series.map((item) => item.label && <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>)}
        {thresholds.map((item) => item.label && <span key={item.label}><i style={{ background: item.color ?? '#ffbf48' }} />{item.label}</span>)}
        {bands.map((band) => band.label && <span key={band.label}><i style={{ background: band.color, height: 8, opacity: 0.6 }} />{band.label}</span>)}
      </div>
    </div>
  );
}

// Polar pattern plot. `half` shows −90°…+90° around broadside; otherwise the full circle.
export function PolarPlot({ title, badge = 'live pattern', traces, scale = 'db', floorDb = -30, half = false, rays = [], description }) {
  const titleId = useId();
  const size = { width: 520, height: half ? 318 : 520 };
  const cx = 260;
  const cy = half ? 268 : 260;
  const radius = 220;
  const rings = scale === 'db' ? [0, -10, -20].filter((value) => value > floorDb) : [1, 0.75, 0.5, 0.25];
  const ringRadius = (value) => (scale === 'db' ? radius * ((value - floorDb) / -floorDb) : radius * value);
  const spokes = half ? [-90, -60, -30, 0, 30, 60, 90] : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  const point = (angle, r) => [cx + r * Math.sin((angle * Math.PI) / 180), cy - r * Math.cos((angle * Math.PI) / 180)];
  const arc = (r) => (half ? `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}` : `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`);

  return (
    <div className="signal-plot ant-polar">
      <div className="plot-heading"><span>{title}</span><span className="plot-live"><i /> {badge}</span></div>
      <svg viewBox={`0 0 ${size.width} ${size.height}`} role="img" aria-labelledby={titleId} aria-describedby={description ? `${titleId}-d` : undefined}>
        <title id={titleId}>{title}</title>
        {description && <desc id={`${titleId}-d`}>{description}</desc>}
        {rings.map((value) => <path key={value} d={arc(ringRadius(value))} className="ant-polar-ring" />)}
        {spokes.map((angle) => {
          const [x, y] = point(angle, radius);
          const [tx, ty] = point(angle, radius + 17);
          return <g key={angle}><line x1={cx} y1={cy} x2={x} y2={y} className="ant-polar-spoke" /><text x={tx} y={ty + 4} textAnchor="middle" className="ant-polar-label">{angle}°</text></g>;
        })}
        {rings.map((value) => <text key={`t${value}`} x={cx + 5} y={cy - ringRadius(value) + 13} className="ant-polar-label">{scale === 'db' ? `${value} dB` : value}</text>)}
        {rays.map((ray) => {
          const [x, y] = point(ray.angle, radius);
          return <line key={ray.label ?? ray.angle} x1={cx} y1={cy} x2={x} y2={y} stroke={ray.color ?? '#ffbf48'} strokeWidth="1.3" strokeDasharray="5 5" />;
        })}
        {traces.map((trace, index) => (
          <path key={trace.label ?? index} d={polarPath(trace.samples, { cx, cy, radius, scale, floorDb, close: !half })} fill={trace.fill ? trace.color : 'none'} fillOpacity={trace.fill ? 0.1 : undefined} stroke={trace.color} strokeWidth={trace.width ?? 2.4} strokeDasharray={trace.dashed ? '6 6' : undefined} opacity={trace.opacity ?? 1} strokeLinejoin="round" />
        ))}
      </svg>
      <div className="plot-legend">
        {traces.map((trace) => trace.label && <span key={trace.label}><i style={{ background: trace.color }} />{trace.label}</span>)}
        {rays.map((ray) => ray.label && <span key={ray.label}><i style={{ background: ray.color ?? '#ffbf48' }} />{ray.label}</span>)}
      </div>
    </div>
  );
}

export function MetricRow({ items }) {
  return (
    <dl className="ant-metrics">
      {items.map((item) => (
        <div key={item.label} className={item.tone ? `tone-${item.tone}` : undefined}>
          <dt>{item.label}</dt>
          <dd>{item.value}{item.unit && <small> {item.unit}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ActionRow({ children }) {
  return <div className="ant-actions">{children}</div>;
}
