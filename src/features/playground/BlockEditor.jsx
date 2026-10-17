import React from 'react';

const PRESETS = ['sine', 'cosine', 'square', 'triangle', 'gaussian', 'sinc', 'step', 'pulse'];
const WRAPPERS = [['add', '+ Add'], ['multiply', '× Multiply'], ['scale', '↕ Scale'], ['timeShift', '↔ Shift'], ['timeScale', '⏱ Time scale'], ['gate', '▯ Gate']];

function BlockTree({ block, depth = 0 }) {
  if (!block) return null;
  const detail = block.type === 'constant' ? block.value : block.type === 'preset' ? block.preset?.type : block.type === 'function' ? block.name : null;
  const children = block.type === 'add' || block.type === 'multiply' ? [block.left, block.right] : block.signal ? [block.signal] : block.args ?? [];
  return <div className="block-tree-node" style={{ '--block-depth': depth }}><span>{block.type}</span>{detail !== null && <strong>{detail}</strong>}{children.length > 0 && <div>{children.map((child, index) => <BlockTree key={index} block={child} depth={depth + 1} />)}</div>}</div>;
}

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

  const preset = state.preset;
  const updatePreset = (changes) => dispatch({ type: 'selectPreset', mode: 'blocks', preset: { ...preset, ...changes } });

  return (
    <div className="visual-block-editor">
      {preset && <div className="signal-block signal-block-source">
        <span>Source controls</span>
        <label>Shape<select value={preset.type} onChange={(event) => updatePreset({ type: event.target.value })}>{PRESETS.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        <label>Amplitude <output>{preset.amplitude ?? 1}</output><input type="range" min="0.2" max="2.5" step="0.1" value={preset.amplitude ?? 1} onChange={(event) => updatePreset({ amplitude: Number(event.target.value) })} /></label>
        {!['gaussian', 'step', 'pulse'].includes(preset.type) && <label>Frequency <output>{preset.frequency ?? 1} Hz</output><input type="range" min="0.5" max="8" step="0.5" value={preset.frequency ?? 1} onChange={(event) => updatePreset({ frequency: Number(event.target.value) })} /></label>}
      </div>}
      <div className="signal-block block-tree"><span>Current signal tree</span><BlockTree block={state.blocks} /></div>
      <div className="block-library" aria-label="Add visual block">{WRAPPERS.map(([wrapper, label]) => <button key={wrapper} type="button" className="block-add" onClick={() => dispatch({ type: 'wrapBlocks', wrapper })}>{label}</button>)}</div>
    </div>
  );
}
