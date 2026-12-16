import React from 'react';
import SignalPlot from './SignalPlot.jsx';
import { niceCeil } from './plotScale.js';
import { operationCatalog, operationSummary } from './operationCatalog.js';

const BEFORE = '#00f0ff';
const AFTER = '#ff4f78';
const SPECTRUM = '#9b7bff';

const finiteValues = (points) => points.map(([, y]) => y).filter(Number.isFinite);
const xExtent = (...sets) => {
  const xs = sets.flatMap((points) => points.filter(([, y]) => Number.isFinite(y)).map(([x]) => x));
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : [-1, 1];
};

function sharedTimeRange(domain, before, after) {
  const [a, b] = xExtent(before, after);
  return [Math.min(domain[0], a), Math.max(domain[1], b)];
}

function sharedAmplitude(before, after) {
  const peak = Math.max(0.5, ...finiteValues(before).map(Math.abs), ...finiteValues(after).map(Math.abs));
  const top = niceCeil(peak * 1.08);
  const allPositive = Math.min(0, ...finiteValues(before), ...finiteValues(after)) >= -1e-6;
  return allPositive ? [-0.1 * top, top] : [-top, top];
}

function spectrumRange(...spectra) {
  const bins = spectra.flat();
  const peak = Math.max(0.05, ...bins.map((bin) => bin.magnitude));
  const significant = bins.filter((bin) => bin.magnitude > peak * 0.06 && bin.frequency > 0).map((bin) => bin.frequency);
  const nyquist = Math.max(1, ...bins.map((bin) => bin.frequency));
  const top = Math.min(nyquist, niceCeil(Math.max(5, (significant.length ? Math.max(...significant) : 5) * 1.25)));
  return { x: [0, top], y: [0, niceCeil(peak * 1.1)] };
}

const usesSampling = (operations) => operations.some((operation) => operation.enabled && operation.type === 'sampling');
const fmt = (value, digits = 2) => (value === null || value === undefined ? '—' : Number(value).toFixed(digits));
const dominant = (spectrum) => {
  let best = null;
  for (const bin of spectrum) if (bin.frequency > 0 && (!best || bin.magnitude > best.magnitude)) best = bin;
  return best && best.magnitude > 0.02 ? best.frequency : null;
};

function Readout({ label, before, after, unit = '', hint }) {
  const changed = before !== after && before !== '—' && after !== '—';
  return (
    <div className="pg-readout" title={hint}>
      <span>{label}</span>
      <strong>{before}<i aria-hidden="true">→</i><b className={changed ? 'is-changed' : ''}>{after}</b>{unit && <small>{unit}</small>}</strong>
    </div>
  );
}

export function ChainDiagram({ operations, focusId, onFocus }) {
  return (
    <nav className="pg-chain" aria-label="Signal chain">
      <button type="button" className={`pg-chain-node is-io ${focusId ? '' : 'is-active'}`} onClick={() => onFocus(null)} aria-pressed={!focusId}>
        <strong>x(t)</strong><small>input</small>
      </button>
      {operations.map((operation, index) => (
        <React.Fragment key={operation.id}>
          <span className="pg-chain-arrow" aria-hidden="true">→</span>
          <button type="button" className={`pg-chain-node ${operation.enabled ? '' : 'is-bypassed'} ${operation.id === focusId ? 'is-active' : ''}`} onClick={() => onFocus(operation.id === focusId ? null : operation.id)} aria-pressed={operation.id === focusId}>
            <strong><span aria-hidden="true">{operationCatalog[operation.type]?.icon} </span>{index + 1}. {operationCatalog[operation.type]?.label ?? operation.type}</strong>
            <small>{operation.enabled ? operationSummary(operation) : 'bypassed'}</small>
          </button>
        </React.Fragment>
      ))}
      <span className="pg-chain-arrow" aria-hidden="true">→</span>
      <button type="button" className={`pg-chain-node is-io ${focusId ? '' : 'is-active'}`} onClick={() => onFocus(null)} aria-pressed={!focusId}>
        <strong>y(t)</strong><small>output</small>
      </button>
    </nav>
  );
}

export default function ComparisonPlots({ result, domain, operations, focusId, onFocus }) {
  const focusIndex = operations.findIndex((operation) => operation.id === focusId);
  const focused = focusIndex >= 0 && result.focus ? operations[focusIndex] : null;
  const entry = focused ? operationCatalog[focused.type] : null;

  const before = focused ? result.focus.before : result.inputPoints;
  const after = focused ? result.focus.after : result.outputPoints;
  const beforeSpectrum = focused ? result.focus.beforeSpectrum : result.inputSpectrum;
  const afterSpectrum = focused ? result.focus.afterSpectrum : result.spectrum;
  const beforeMetrics = focused ? result.focus.beforeMetrics : result.metrics.input;
  const afterMetrics = focused ? result.focus.afterMetrics : result.metrics.output;
  const beforeSampled = usesSampling(focused ? operations.slice(0, focusIndex) : []);
  const afterSampled = usesSampling(focused ? operations.slice(0, focusIndex + 1) : operations);

  const time = sharedTimeRange(domain, before, after);
  const amplitude = sharedAmplitude(before, after);
  const spectrum = spectrumRange(beforeSpectrum, afterSpectrum);
  const toSeries = (points, color, label, sampled) => (sampled
    ? [{ label: `${label} (dots joined)`, color, points: points.filter(([, y]) => Number.isFinite(y)), dashed: true, width: 1.2, opacity: 0.55 }, { color, points, markers: true }]
    : [{ label, color, points }]);

  const activeCount = operations.filter((operation) => operation.enabled).length;
  const beforeLabel = focused ? `Before step ${focusIndex + 1}` : 'Input x(t)';
  const afterLabel = focused ? `After step ${focusIndex + 1}` : 'Output y(t)';

  return (
    <section className="pg-main" aria-labelledby="comparison-title">
      <div className="pg-card-heading">
        <span className="pg-step-badge">3</span>
        <div><h2 id="comparison-title">Observe what changed</h2><p>Click any block in the chain to look at that single step.</p></div>
      </div>
      <ChainDiagram operations={operations} focusId={focused ? focusId : null} onFocus={onFocus} />

      <div className={`pg-explain ${focused ? 'is-step' : ''}`} aria-live="polite">
        {focused ? (
          <>
            <div className="pg-explain-head"><span>Step {focusIndex + 1} · {entry?.label}</span>{!focused.enabled && <em>bypassed — the signal passes through unchanged</em>}</div>
            <code>{entry?.formula}</code>
            <p>{entry?.description}</p>
            <p className="pg-notice"><b>What to notice:</b> {entry?.notice}</p>
          </>
        ) : (
          <>
            <div className="pg-explain-head"><span>Whole chain</span></div>
            <p>{operations.length
              ? <>The cyan curve is your input x(t). The pink curve is the output y(t) after {activeCount === 1 ? 'the one active step' : `all ${activeCount} active steps`}; the input is drawn faintly behind it so you can compare the two.</>
              : <>The chain is empty, so the output equals the input. Use <b>Add a step</b> in the processing chain — try <b>Amplitude</b> first, then <b>Noise</b>.</>}</p>
          </>
        )}
      </div>

      <div className="pg-plots">
        <SignalPlot title={beforeLabel} series={toSeries(before, BEFORE, focused ? 'before' : 'x(t)', beforeSampled)} xRange={time} yRange={amplitude} />
        <SignalPlot title={afterLabel} series={[{ label: focused ? 'before (ghost)' : 'x(t) ghost', color: BEFORE, points: before, opacity: 0.22, width: 1.5 }, ...toSeries(after, AFTER, focused ? 'after' : 'y(t)', afterSampled)]} xRange={time} yRange={amplitude} />
        <SignalPlot
          title="Frequency spectrum"
          tone="violet"
          xUnit="Hz"
          yLabel="magnitude"
          height={150}
          series={[
            { label: focused ? 'before' : 'input', color: BEFORE, points: beforeSpectrum.map(({ frequency, magnitude }) => [frequency, magnitude]), dashed: true, width: 1.4, opacity: 0.7 },
            { label: focused ? 'after' : 'output', color: SPECTRUM, points: afterSpectrum.map(({ frequency, magnitude }) => [frequency, magnitude]) },
          ]}
          xRange={spectrum.x}
          yRange={spectrum.y}
          caption="Each peak is a frequency present in the signal. Its height tells you how strong that frequency is."
        />
      </div>

      <div className="pg-readouts">
        <Readout label="Peak value" before={fmt(beforeMetrics.peak)} after={fmt(afterMetrics.peak)} hint="Largest absolute value of the signal" />
        <Readout label="RMS (average power)" before={fmt(beforeMetrics.rms)} after={fmt(afterMetrics.rms)} hint="Root-mean-square: a measure of the signal's average strength" />
        <Readout label="Strongest frequency" before={dominant(beforeSpectrum) === null ? '—' : fmt(dominant(beforeSpectrum), 1)} after={dominant(afterSpectrum) === null ? '—' : fmt(dominant(afterSpectrum), 1)} unit="Hz" hint="Frequency of the tallest spectrum peak (ignoring DC)" />
      </div>
      {result.warnings.length > 0 && <div className="workspace-warnings" role="status">{result.warnings.map((warning) => <p key={warning}>⚠ {warning}</p>)}</div>}
    </section>
  );
}
