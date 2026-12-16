import React, { useMemo } from 'react';
import BlockEditor from './BlockEditor.jsx';
import { presetToAst } from './signalModels.js';
import MiniWave from './MiniWave.jsx';

const presets = [
  ['sine', 'Sine', 'A pure single tone'],
  ['cosine', 'Cosine', 'A sine shifted by 90°'],
  ['square', 'Square', 'Rich in odd harmonics'],
  ['triangle', 'Triangle', 'Softer odd harmonics'],
  ['gaussian', 'Gaussian', 'Smooth bell-shaped pulse'],
  ['sinc', 'Sinc', 'The ideal low-pass shape'],
  ['step', 'Step', 'Switches on at t = 0'],
  ['pulse', 'Pulse', 'A rectangular window'],
  ['impulse', 'Impulse', 'A very short spike'],
  ['exponential', 'Exponential', 'Decays over time'],
];
const iconPreset = { sine: 1.5, cosine: 1.5, square: 1.5, triangle: 1.5, sinc: 4 };
const examples = ['sin(2 * pi * 3 * t)', 'sin(2 * pi * 2 * t) + 0.4 * sin(2 * pi * 9 * t)', 'gaussian(t, 0.25)', 'square(2 * pi * t)', 'sinc(6 * t)'];
const hasFrequency = (type) => !['gaussian', 'step', 'pulse', 'impulse', 'exponential'].includes(type);

function PresetIcon({ type }) {
  const ast = useMemo(() => presetToAst({
    type, amplitude: 1, frequency: iconPreset[type] ?? 1, sigma: 0.3, center: 0,
    ...(type === 'pulse' ? { width: 0.8 } : {}), ...(type === 'impulse' ? { width: 0.05 } : {}), ...(type === 'exponential' ? { rate: -2 } : {}),
  }), [type]);
  return <MiniWave ast={ast} />;
}

export default function SignalEditor({ state, dispatch }) {
  const preset = state.preset;
  const updatePreset = (changes) => dispatch({ type: 'selectPreset', mode: state.editorMode, preset: { ...preset, ...changes } });
  return (
    <section className="pg-card" aria-labelledby="signal-editor-title">
      <div className="pg-card-heading">
        <span className="pg-step-badge">1</span>
        <div><h2 id="signal-editor-title">Choose an input signal</h2><p>This is x(t), the signal that enters your chain.</p></div>
      </div>
      <div className="editor-tabs" role="tablist" aria-label="Signal editing method">
        {[['preset', 'Presets'], ['blocks', 'Wave builder'], ['formula', 'Formula']].map(([mode, label]) => (
          <button key={mode} type="button" role="tab" aria-selected={state.editorMode === mode} className={state.editorMode === mode ? 'is-active' : ''} onClick={() => dispatch({ type: 'selectEditor', mode })}>{label}</button>
        ))}
      </div>

      {state.editorMode === 'preset' && (
        <>
          <div className="preset-grid" aria-label="Signal presets">
            {presets.map(([type, label, hint]) => (
              <button key={type} type="button" title={hint} aria-pressed={preset?.type === type} className={preset?.type === type ? 'is-active' : ''}
                onClick={() => dispatch({ type: 'selectPreset', preset: { type, amplitude: preset?.amplitude ?? 1, frequency: preset?.frequency ?? 1 } })}>
                <PresetIcon type={type} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          {preset && (
            <div className="pg-source-controls">
              <label><span>Amplitude <output>{preset.amplitude ?? 1}</output></span><input type="range" min="0.2" max="2" step="0.1" value={preset.amplitude ?? 1} onChange={(event) => updatePreset({ amplitude: Number(event.target.value) })} /></label>
              {hasFrequency(preset.type) && <label><span>Frequency <output>{preset.frequency ?? 1} Hz</output></span><input type="range" min="0.5" max="12" step="0.5" value={preset.frequency ?? 1} onChange={(event) => updatePreset({ frequency: Number(event.target.value) })} /></label>}
            </div>
          )}
        </>
      )}

      {state.editorMode === 'blocks' && <BlockEditor state={state} dispatch={dispatch} />}

      {state.editorMode === 'formula' && (
        <div className="formula-editor">
          <label htmlFor="signal-formula">Write x(t) as a formula</label>
          <textarea
            id="signal-formula"
            value={state.formula}
            spellCheck="false"
            aria-invalid={Boolean(state.error)}
            aria-describedby="formula-help formula-error"
            onChange={(event) => dispatch({ type: 'setFormula', value: event.target.value })}
          />
          <p id="formula-help">Use t, pi, e, + − * / ^ and sin, cos, abs, exp, sqrt, square, triangle, pulse, step, sinc, gaussian.</p>
          <div className="formula-examples" aria-label="Formula examples">
            {examples.map((example) => <button type="button" key={example} onClick={() => dispatch({ type: 'setFormula', value: example })}>{example}</button>)}
          </div>
          <p id="formula-error" className="formula-error" aria-live="polite">{state.error?.announcement ?? ''}</p>
        </div>
      )}
      {state.editorMode !== 'formula' && <p className="pg-formula-readout"><span>x(t) =</span> <code>{state.formula}</code></p>}
    </section>
  );
}
