import React, { useMemo, useReducer, useState } from 'react';
import SignalEditor from '../features/playground/SignalEditor.jsx';
import PipelineEditor from '../features/playground/PipelineEditor.jsx';
import ComparisonPlots from '../features/playground/ComparisonPlots.jsx';
import { experiments } from '../features/playground/operationCatalog.js';
import { createPlaygroundState, playgroundReducer } from '../features/playground/playgroundReducer.js';
import { runSignalEngine } from '../features/playground/signalEngine.js';

function ExperimentMission({ experiment, onClose }) {
  return (
    <div className="pg-mission" role="region" aria-label={`Experiment: ${experiment.title}`}>
      <div>
        <span>Experiment · {experiment.level}</span>
        <h3>{experiment.title}</h3>
        <p>{experiment.goal}</p>
      </div>
      <ol>{experiment.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <button type="button" onClick={onClose} aria-label="Close experiment">×</button>
    </div>
  );
}

export default function Playground({ starter, embedded = false }) {
  const [state, dispatch] = useReducer(playgroundReducer, starter, createPlaygroundState);
  const [focusRequest, setFocusRequest] = useState(null);
  const focusId = state.operations.some((operation) => operation.id === focusRequest) ? focusRequest : null;
  const focusIndex = focusId ? state.operations.findIndex((operation) => operation.id === focusId) : null;

  const result = useMemo(() => runSignalEngine({
    ast: state.lastValidAst,
    domain: state.domain,
    resolution: state.resolution,
    operations: state.operations,
    focusIndex,
  }), [state.lastValidAst, state.domain, state.resolution, state.operations, focusIndex]);

  const activeExperiment = experiments.find((experiment) => experiment.id === state.experimentId) ?? null;
  const loadExperiment = (experiment) => {
    dispatch({ type: 'loadExperiment', experiment });
    setFocusRequest('operation-1');
  };

  return (
    <div className={`playground-page ${embedded ? 'is-embedded' : ''}`}>
      {!embedded && (
        <header className="playground-hero page-shell">
          <div>
            <span className="section-kicker">Signal playground</span>
            <h1>Build a signal. <span>Change it. See why.</span></h1>
            <p>Pick an input, add processing steps such as sampling, filtering, or modulation, and compare the signal before and after every step — in time and in frequency.</p>
          </div>
        </header>
      )}

      {!embedded && (
        <section className="pg-experiments page-shell" aria-labelledby="experiments-title">
          <h2 id="experiments-title">Start with a guided experiment <small>or build your own below</small></h2>
          <div className="pg-experiment-grid">
            {experiments.map((experiment) => (
              <button key={experiment.id} type="button" className={experiment.id === state.experimentId ? 'is-active' : ''} onClick={() => loadExperiment(experiment)}>
                <span>{experiment.level}</span>
                <strong>{experiment.title}</strong>
                <small>{experiment.goal}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="pg-workspace page-shell">
        <aside className="pg-side" aria-label="Signal and chain controls">
          <SignalEditor state={state} dispatch={dispatch} />
          <PipelineEditor state={state} dispatch={dispatch} focusId={focusId} onFocus={setFocusRequest} sampleRate={result.sampleRate} />
          <div className="workspace-footer-actions">
            <button type="button" className="studio-button" onClick={() => { dispatch({ type: 'reset' }); setFocusRequest(null); }}>↺ Start over</button>
            <label>Plot detail
              <select value={state.resolution} onChange={(event) => dispatch({ type: 'setResolution', resolution: Number(event.target.value) })}>
                <option value="256">Fast · 256</option><option value="512">Balanced · 512</option><option value="1024">Fine · 1024</option>
              </select>
            </label>
          </div>
        </aside>
        <div className="pg-main-column">
          {activeExperiment && <ExperimentMission experiment={activeExperiment} onClose={() => dispatch({ type: 'clearExperiment' })} />}
          <ComparisonPlots result={result} domain={state.domain} operations={state.operations} focusId={focusId} onFocus={setFocusRequest} />
        </div>
      </div>
    </div>
  );
}
