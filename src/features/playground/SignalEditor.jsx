import React from 'react';
import BlockEditor from './BlockEditor.jsx';

const presets = [
  ['sine', 'Sine'], ['cosine', 'Cosine'], ['square', 'Square'], ['triangle', 'Triangle'],
  ['gaussian', 'Gaussian'], ['sinc', 'Sinc'], ['step', 'Step'], ['pulse', 'Pulse'], ['impulse', 'Impulse'], ['exponential', 'Exponential'],
];
const examples = ['sin(2 * pi * 3 * t)', 'gaussian(t, 0.35)', 'square(2 * pi * t)', 'sinc(4 * t)'];

export default function SignalEditor({ state, dispatch }) {
  return (
    <section className="playground-editor glass-panel" aria-labelledby="signal-editor-title">
      <div className="workspace-card-heading">
        <div><span>01 · Signal source</span><h2 id="signal-editor-title">Build your input</h2></div>
        <span className="status-pill tone-success"><i /> safe parser</span>
      </div>
      <div className="editor-tabs" role="tablist" aria-label="Signal editing method">
        {[
          ['preset', 'Presets'], ['blocks', 'Visual blocks'], ['formula', 'Formula'],
        ].map(([mode, label]) => (
          <button key={mode} type="button" role="tab" aria-selected={state.editorMode === mode} className={state.editorMode === mode ? 'is-active' : ''} onClick={() => dispatch({ type: 'selectEditor', mode })}>{label}</button>
        ))}
      </div>

      {state.editorMode === 'preset' && (
        <div className="preset-grid" role="list" aria-label="Signal presets">
          {presets.map(([type, label]) => (
            <button key={type} type="button" className={state.preset?.type === type ? 'is-active' : ''} onClick={() => dispatch({ type: 'selectPreset', preset: { type, amplitude: 1, frequency: 1 } })}>
              <i className={`preset-icon preset-${type}`} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {state.editorMode === 'blocks' && <BlockEditor state={state} dispatch={dispatch} />}

      {state.editorMode === 'formula' && (
        <div className="formula-editor">
          <label htmlFor="signal-formula">Signal formula</label>
          <textarea
            id="signal-formula"
            value={state.formula}
            spellCheck="false"
            aria-invalid={Boolean(state.error)}
            aria-describedby="formula-help formula-error"
            onChange={(event) => dispatch({ type: 'setFormula', value: event.target.value })}
          />
          <p id="formula-help">Use t, pi, e, + − × ÷ ^ and sin, cos, abs, exp, sqrt, square, triangle, pulse, step, sinc, gaussian.</p>
          <div className="formula-examples" aria-label="Formula examples">
            {examples.map((example) => <button type="button" key={example} onClick={() => dispatch({ type: 'setFormula', value: example })}>{example}</button>)}
          </div>
          <p id="formula-error" className="formula-error" aria-live="polite">{state.error?.announcement ?? ''}</p>
        </div>
      )}
    </section>
  );
}
