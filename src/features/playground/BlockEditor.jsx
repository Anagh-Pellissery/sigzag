import React from 'react';

const PRESETS = ['sine', 'cosine', 'square', 'triangle', 'gaussian', 'sinc', 'step', 'pulse'];

export default function BlockEditor({ state, dispatch }) {
  if (!state.blocksAvailable) {
    return (
      <div className="block-unavailable" role="status">
        <strong>This formula stays in Formula mode.</strong>
        <p>{state.blockReason}</p>
        <button type="button" className="studio-button" onClick={() => dispatch({ type: 'selectPreset', preset: { type: 'sine', frequency: 1, amplitude: 1 } })}>
          Start a visual signal
        </button>
      </div>
    );
  }

  const preset = state.preset ?? { type: 'sine', frequency: 1, amplitude: 1 };
  const updatePreset = (changes) => dispatch({ type: 'selectPreset', preset: { ...preset, ...changes } });
  const addOffset = () => dispatch({
    type: 'setBlocks',
    blocks: {
      type: 'add',
      left: { type: 'preset', preset },
      right: { type: 'constant', value: 0.5 },
    },
  });

  return (
    <div className="visual-block-editor">
      <div className="signal-block signal-block-source">
        <span>Source</span>
        <label>
          Shape
          <select value={preset.type} onChange={(event) => updatePreset({ type: event.target.value })}>
            {PRESETS.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <span className="block-connector" aria-hidden="true">→</span>
      <div className="signal-block">
        <span>Shape it</span>
        <label>
          Amplitude <output>{preset.amplitude ?? 1}</output>
          <input type="range" min="0.2" max="2.5" step="0.1" value={preset.amplitude ?? 1} onChange={(event) => updatePreset({ amplitude: Number(event.target.value) })} />
        </label>
        {!['gaussian', 'step', 'pulse'].includes(preset.type) && (
          <label>
            Frequency <output>{preset.frequency ?? 1} Hz</output>
            <input type="range" min="0.5" max="8" step="0.5" value={preset.frequency ?? 1} onChange={(event) => updatePreset({ frequency: Number(event.target.value) })} />
          </label>
        )}
      </div>
      <button type="button" className="block-add" onClick={addOffset}>＋ Add 0.5 offset block</button>
    </div>
  );
}
