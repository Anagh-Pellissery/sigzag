import React from 'react';
import Plot from '../communication/Plot.jsx';

const yRange = (points) => {
  const values = points.map(([, value]) => value).filter(Number.isFinite);
  const peak = Math.max(1, ...values.map(Math.abs));
  return [-peak * 1.15, peak * 1.15];
};

export default function ComparisonPlots({ result, domain }) {
  const spectrumPoints = result.spectrum.map(({ frequency, magnitude }) => [frequency, magnitude]);
  const maxFrequency = spectrumPoints.at(-1)?.[0] ?? 1;
  const maxMagnitude = Math.max(1, ...spectrumPoints.map(([, value]) => value));
  const outputDomain = result.outputPoints.length
    ? [Math.min(...result.outputPoints.map(([x]) => x)), Math.max(...result.outputPoints.map(([x]) => x))]
    : domain;
  return (
    <section className="comparison-workspace" aria-labelledby="comparison-title">
      <div className="workspace-card-heading">
        <div><span>03 · Observe</span><h2 id="comparison-title">See every change together</h2></div>
        <span className="plot-live"><i /> synchronized</span>
      </div>
      <div className="comparison-grid">
        <Plot title="Input · time domain" description="The original signal before transformations." series={[{ label: 'input', color: '#00f0ff', points: result.inputPoints }]} range={{ x: domain, y: yRange(result.inputPoints) }} height={190} />
        <Plot title="Output · time domain" description={result.observation} series={[{ label: 'output', color: '#ff4f78', points: result.outputPoints, markers: result.outputStyle === 'samples' }]} range={{ x: outputDomain, y: yRange(result.outputPoints) }} height={190} />
        <div className="spectrum-wide">
          <Plot title="Output · frequency spectrum" description="Magnitude of the output at each estimated frequency." xLabel="frequency →" yLabel="magnitude" series={[{ label: 'magnitude', color: '#9b7bff', points: spectrumPoints }]} range={{ x: [0, maxFrequency], y: [0, maxMagnitude * 1.15] }} height={180} />
        </div>
      </div>
      <div className="metric-strip">
        <div><span>Input peak</span><strong>{result.metrics.input.peak.toFixed(2)}</strong></div>
        <div><span>Output peak</span><strong>{result.metrics.output.peak.toFixed(2)}</strong></div>
        <div><span>Output RMS</span><strong>{result.metrics.output.rms.toFixed(2)}</strong></div>
        <p>{result.observation}</p>
      </div>
      {result.warnings.length > 0 && <div className="workspace-warnings" role="status">{result.warnings.map((warning) => <p key={warning}>⚠ {warning}</p>)}</div>}
    </section>
  );
}
