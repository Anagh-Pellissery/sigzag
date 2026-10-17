import React, { useMemo, useReducer } from 'react';
import SignalEditor from '../features/playground/SignalEditor.jsx';
import PipelineEditor from '../features/playground/PipelineEditor.jsx';
import ComparisonPlots from '../features/playground/ComparisonPlots.jsx';
import { createPlaygroundState, playgroundReducer } from '../features/playground/playgroundReducer.js';
import { runSignalEngine } from '../features/playground/signalEngine.js';

export default function Playground({ starter, embedded = false }) {
  const [state, dispatch] = useReducer(playgroundReducer, starter, createPlaygroundState);
  const result = useMemo(() => runSignalEngine({
    ast: state.lastValidAst,
    domain: state.domain,
    resolution: state.resolution,
    operations: state.operations,
  }), [state.lastValidAst, state.domain, state.resolution, state.operations]);

  return (
    <div className={`playground-page ${embedded ? 'is-embedded' : ''}`}>
      {!embedded && (
        <header className="playground-hero page-shell">
          <div>
            <span className="section-kicker">Open signal studio</span>
            <h1>Build it. Transform it. <span>Understand it.</span></h1>
            <p>Start with a friendly preset, combine visual blocks, or write a safe formula. Then create a signal-processing chain and compare every result live.</p>
          </div>
          <div className="playground-hero-badge"><span>LOCAL</span><strong>No code execution</strong><small>Your formula is parsed into safe signal math.</small></div>
        </header>
      )}
      <div className="playground-workspace page-shell">
        <div className="playground-side">
          <SignalEditor state={state} dispatch={dispatch} />
          <PipelineEditor state={state} dispatch={dispatch} />
          <div className="workspace-footer-actions">
            <button type="button" className="studio-button" onClick={() => dispatch({ type: 'reset' })}>Reset guided setup</button>
            <label>Detail
              <select value={state.resolution} onChange={(event) => dispatch({ type: 'setResolution', resolution: Number(event.target.value) })}>
                <option value="256">Fast · 256</option><option value="512">Balanced · 512</option><option value="1024">Refined · 1024</option>
              </select>
            </label>
          </div>
        </div>
        <ComparisonPlots result={result} domain={state.domain} />
      </div>
    </div>
  );
}
