import React from 'react';

const operationCatalog = [
  ['amplitude', 'Amplitude', { factor: 1.5 }],
  ['timeShift', 'Time shift', { amount: 0.25 }],
  ['timeScale', 'Time scale', { factor: 1.5 }],
  ['add', 'Add signal', { formula: '0.5' }],
  ['multiply', 'Multiply signal', { formula: 'cos(2 * pi * t)' }],
  ['noise', 'Noise', { amplitude: 0.15, seed: 7 }],
  ['sampling', 'Sampling', { every: 4 }],
  ['quantization', 'Quantization', { levels: 8 }],
  ['am', 'AM modulation', { carrierFrequency: 8, index: 0.7 }],
  ['fm', 'FM modulation', { carrierFrequency: 8, deviation: 2 }],
  ['convolution', 'Convolution', { kernel: [0.25, 0.5, 0.25] }],
];

const labels = Object.fromEntries(operationCatalog.map(([type, label]) => [type, label]));

function ParameterEditor({ operation, dispatch }) {
  if (operation.type === 'add' || operation.type === 'multiply') return <label className="pipeline-param">Signal formula<input type="text" value={operation.draftFormula ?? operation.params.formula ?? ''} onChange={(event) => dispatch({ type: 'updateOperationFormula', id: operation.id, value: event.target.value })} /><small>The previous valid signal stays active while you correct an error.</small>{operation.error && <span className="pipeline-error" role="status">{operation.error}</span>}</label>;
  if (operation.type === 'convolution') return <label className="pipeline-param">Kernel coefficients<input type="text" value={operation.draftKernel ?? operation.params.kernel.join(', ')} onChange={(event) => dispatch({ type: 'updateOperationKernel', id: operation.id, value: event.target.value })} /><small>Comma-separated, applied from the current sample backward.</small>{operation.error && <span className="pipeline-error" role="status">{operation.error}</span>}</label>;
  const entries = Object.entries(operation.params).filter(([, value]) => typeof value === 'number');
  if (!entries.length) return null;
  return entries.map(([name, value]) => (
    <label className="pipeline-param" key={name}>
      <span>{name.replace(/([A-Z])/g, ' $1')} <output>{value}</output></span>
      <input
        type="range"
        min={name === 'levels' ? 2 : name === 'seed' ? 1 : 0}
        max={name === 'carrierFrequency' ? 20 : name === 'levels' ? 32 : name === 'seed' ? 99 : 5}
        step={name === 'levels' || name === 'seed' || name === 'every' ? 1 : 0.05}
        value={value}
        onChange={(event) => dispatch({ type: 'updateOperation', id: operation.id, params: { [name]: Number(event.target.value) } })}
      />
    </label>
  ));
}

export default function PipelineEditor({ state, dispatch }) {
  const add = (type) => {
    const [, , params] = operationCatalog.find(([catalogType]) => catalogType === type);
    dispatch({ type: 'addOperation', operation: { type, enabled: true, params } });
  };
  return (
    <section className="pipeline-editor glass-panel" aria-labelledby="pipeline-title">
      <div className="workspace-card-heading">
        <div><span>02 · Transformations</span><h2 id="pipeline-title">Shape the journey</h2></div>
        <span className="operation-count">{state.operations.filter(({ enabled }) => enabled).length} active</span>
      </div>
      <label className="operation-picker">
        Add an operation
        <select value="" onChange={(event) => { if (event.target.value) add(event.target.value); }}>
          <option value="">Choose…</option>
          {operationCatalog.map(([type, label]) => <option value={type} key={type}>{label}</option>)}
        </select>
      </label>
      <ol className="pipeline-list">
        {state.operations.map((operation, index) => (
          <li key={operation.id} className={operation.enabled ? '' : 'is-bypassed'}>
            <div className="pipeline-item-top">
              <span className="pipeline-index">{String(index + 1).padStart(2, '0')}</span>
              <strong>{labels[operation.type] ?? operation.type}</strong>
              <div className="pipeline-actions">
                <button type="button" disabled={index === 0} onClick={() => dispatch({ type: 'moveOperation', id: operation.id, direction: -1 })} aria-label={`Move ${labels[operation.type]} up`}>↑</button>
                <button type="button" disabled={index === state.operations.length - 1} onClick={() => dispatch({ type: 'moveOperation', id: operation.id, direction: 1 })} aria-label={`Move ${labels[operation.type]} down`}>↓</button>
                <button type="button" onClick={() => dispatch({ type: 'toggleOperation', id: operation.id })}>{operation.enabled ? 'Bypass' : 'Enable'}</button>
                <button type="button" onClick={() => dispatch({ type: 'removeOperation', id: operation.id })} aria-label={`Remove ${labels[operation.type]}`}>×</button>
              </div>
            </div>
            <ParameterEditor operation={operation} dispatch={dispatch} />
          </li>
        ))}
      </ol>
      {!state.operations.length && <p className="pipeline-empty">Your signal currently passes through unchanged. Add an operation and watch each view respond.</p>}
    </section>
  );
}
