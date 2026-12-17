import React, { useEffect, useRef } from 'react';
import { defaultParams, operationCatalog, operationCategories, operationSummary, paramSpec } from './operationCatalog.js';
import { buildTimeKernel, KERNEL_SHAPES } from './transformPipeline.js';

const labelOf = (type) => operationCatalog[type]?.label ?? type;
const fmtHz = (value) => (value >= 10 ? value.toFixed(0) : value.toFixed(1));

function ParameterEditor({ operation, dispatch, sampleRate }) {
  const entry = operationCatalog[operation.type];
  if (entry?.formulaParam) {
    return (
      <label className="pipeline-param">
        <span>Second signal g(t)</span>
        <input type="text" spellCheck="false" value={operation.draftFormula ?? operation.params.formula ?? ''} onChange={(event) => dispatch({ type: 'updateOperationFormula', id: operation.id, value: event.target.value })} />
        <small>Any formula in t. The last valid version stays active while you type.</small>
        {operation.error && <span className="pipeline-error" role="status">{operation.error}</span>}
      </label>
    );
  }
  if (Array.isArray(operation.params.kernel) && !operation.params.shape) {
    return (
      <div className="pipeline-param">
        <label htmlFor={`kernel-${operation.id}`}><span>Kernel h[k] (one weight per sample)</span></label>
        <input id={`kernel-${operation.id}`} type="text" spellCheck="false" value={operation.draftKernel ?? operation.params.kernel.join(', ')} onChange={(event) => dispatch({ type: 'updateOperationKernel', id: operation.id, value: event.target.value })} />
        {operation.error && <span className="pipeline-error" role="status">{operation.error}</span>}
      </div>
    );
  }
  const shapePicker = entry?.shapeParam && (
    <div className="pipeline-param">
      <span>Kernel shape h(t)</span>
      <div className="kernel-presets" role="radiogroup" aria-label="Kernel shape">
        {KERNEL_SHAPES.map(([shape, label]) => (
          <button key={shape} type="button" role="radio" aria-checked={operation.params.shape === shape} className={operation.params.shape === shape ? 'is-active' : ''}
            onClick={() => dispatch({ type: 'updateOperation', id: operation.id, params: { shape } })}>{label}</button>
        ))}
      </div>
      <KernelPreview shape={operation.params.shape} width={operation.params.width} />
    </div>
  );
  const sliders = Object.entries(operation.params).filter(([, value]) => typeof value === 'number').map(([name, value]) => {
    const spec = paramSpec(operation.type, name);
    return (
      <label className="pipeline-param" key={name}>
        <span>{spec.label} <output>{value}{spec.unit ? ` ${spec.unit}` : ''}</output></span>
        <input type="range" min={spec.min} max={spec.max} step={spec.step} value={value}
          onChange={(event) => dispatch({ type: 'updateOperation', id: operation.id, params: { [name]: Number(event.target.value) } })} />
        {operation.type === 'sampling' && name === 'every' && sampleRate > 0 && (
          <small className="nyquist-readout">Sample rate fₛ ≈ <b>{fmtHz(sampleRate / value)} Hz</b> → frequencies above <b>{fmtHz(sampleRate / value / 2)} Hz</b> will alias.</small>
        )}
      </label>
    );
  });
  return <>{shapePicker}{sliders}</>;
}

const PREVIEW = { from: -0.4, to: 0.7, width: 260, height: 56, dt: 0.004 };

function KernelPreview({ shape, width }) {
  const taps = buildTimeKernel(shape, width ?? 0.2, PREVIEW.dt);
  const toX = (t) => ((t - PREVIEW.from) / (PREVIEW.to - PREVIEW.from)) * PREVIEW.width;
  const peak = Math.max(...taps.map(([, w]) => Math.abs(w)), 1e-9);
  const base = shape === 'edge' ? PREVIEW.height / 2 : PREVIEW.height - 8;
  const scale = shape === 'edge' ? PREVIEW.height / 2 - 6 : PREVIEW.height - 16;
  const toY = (w) => base - (w / peak) * scale;
  const impulses = shape === 'echo' || shape === 'edge';
  const area = impulses ? '' : `M${toX(taps[0][0] * PREVIEW.dt)} ${base} ${taps.map(([k, w]) => `L${toX(k * PREVIEW.dt).toFixed(1)} ${toY(w).toFixed(1)}`).join(' ')} L${toX(taps.at(-1)[0] * PREVIEW.dt)} ${base} Z`;
  return (
    <svg className="kernel-preview" viewBox={`0 0 ${PREVIEW.width} ${PREVIEW.height}`} role="img" aria-label={`Kernel h(t): ${shape}, ${width} seconds wide`}>
      <line x1="0" x2={PREVIEW.width} y1={base} y2={base} className="kp-axis" />
      <line x1={toX(0)} x2={toX(0)} y1="2" y2={PREVIEW.height} className="kp-zero" />
      <text x={toX(0) + 3} y="11" className="kp-label">t = 0</text>
      {impulses
        ? taps.map(([k, w]) => <g key={k}><line x1={toX(k * PREVIEW.dt)} x2={toX(k * PREVIEW.dt)} y1={base} y2={toY(w)} className="kp-stem" /><circle cx={toX(k * PREVIEW.dt)} cy={toY(w)} r="3" className="kp-dot" /></g>)
        : <path d={area} className="kp-area" />}
    </svg>
  );
}

export default function PipelineEditor({ state, dispatch, focusId, onFocus, sampleRate }) {
  const listRef = useRef(null);
  const pendingFocus = useRef(false);

  useEffect(() => {
    if (!pendingFocus.current || !focusId) return;
    pendingFocus.current = false;
    // Scroll only the control panel (never the page) so the plots stay where they are.
    const item = listRef.current?.querySelector(`[data-step="${focusId}"]`);
    const panel = item?.closest('.pg-side');
    if (!item || !panel || panel.scrollHeight <= panel.clientHeight) return;
    const itemBox = item.getBoundingClientRect();
    const panelBox = panel.getBoundingClientRect();
    if (itemBox.top < panelBox.top || itemBox.bottom > panelBox.bottom) {
      panel.scrollTo({ top: panel.scrollTop + itemBox.top - panelBox.top - 12, behavior: 'smooth' });
    }
  }, [focusId, state.operations.length]);

  const add = (type) => {
    const id = `operation-${state.nextOperationId}`;
    dispatch({ type: 'addOperation', operation: { id, type, enabled: true, params: defaultParams(type) } });
    pendingFocus.current = true;
    onFocus(id);
  };

  return (
    <section className="pg-card" aria-labelledby="pipeline-title">
      <div className="pg-card-heading">
        <span className="pg-step-badge">2</span>
        <div><h2 id="pipeline-title">Build the processing chain</h2><p>Steps run top to bottom. Select one to edit it and see its effect.</p></div>
      </div>

      <ol className="pipeline-list" ref={listRef}>
        {state.operations.map((operation, index) => {
          const entry = operationCatalog[operation.type];
          const open = operation.id === focusId;
          return (
            <li key={operation.id} data-step={operation.id} className={`${operation.enabled ? '' : 'is-bypassed'} ${open ? 'is-open' : ''}`}>
              <div className="pipeline-item-top">
                <button type="button" className="pipeline-select" aria-expanded={open} onClick={() => onFocus(open ? null : operation.id)}>
                  <span className="pipeline-index">{index + 1}</span>
                  <span className="pipeline-icon" aria-hidden="true">{entry?.icon ?? '•'}</span>
                  <span className="pipeline-name"><strong>{labelOf(operation.type)}</strong><small>{operation.enabled ? operationSummary(operation) : 'bypassed'}</small></span>
                </button>
                <div className="pipeline-actions">
                  <button type="button" disabled={index === 0} onClick={() => dispatch({ type: 'moveOperation', id: operation.id, direction: -1 })} aria-label={`Move ${labelOf(operation.type)} earlier`} title="Move earlier">↑</button>
                  <button type="button" disabled={index === state.operations.length - 1} onClick={() => dispatch({ type: 'moveOperation', id: operation.id, direction: 1 })} aria-label={`Move ${labelOf(operation.type)} later`} title="Move later">↓</button>
                  <button type="button" aria-pressed={!operation.enabled} onClick={() => dispatch({ type: 'toggleOperation', id: operation.id })} aria-label={`${operation.enabled ? 'Bypass' : 'Enable'} ${labelOf(operation.type)}`} title={operation.enabled ? 'Bypass (skip) this step' : 'Turn this step back on'}>{operation.enabled ? '⏻' : '○'}</button>
                  <button type="button" onClick={() => { if (open) onFocus(null); dispatch({ type: 'removeOperation', id: operation.id }); }} aria-label={`Remove ${labelOf(operation.type)}`} title="Remove">×</button>
                </div>
              </div>
              {open && (
                <div className="pipeline-body">
                  {entry && <code className="pipeline-formula">{entry.formula}</code>}
                  <ParameterEditor operation={operation} dispatch={dispatch} sampleRate={sampleRate} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {!state.operations.length && <p className="pipeline-empty">No steps yet, so y(t) = x(t). Add a step below and watch the output change.</p>}

      <div className="op-palette" aria-label="Add a step">
        <span className="op-palette-title">Add a step</span>
        {operationCategories.map(([category, title]) => (
          <div key={category} className="op-palette-group">
            <small>{title}</small>
            <div>
              {Object.entries(operationCatalog).filter(([, entry]) => entry.category === category).map(([type, entry]) => (
                <button key={type} type="button" data-op={type} title={entry.description} onClick={() => add(type)}>
                  <span aria-hidden="true">{entry.icon}</span>{entry.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
