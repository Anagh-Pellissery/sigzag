import React, { useMemo, useState } from 'react';
import MiniWave from './MiniWave.jsx';
import {
  createLayer, describeLayer, LAYER_COLORS, layerToAst, MAX_LAYERS, recipeTemplates, SHAPES, shapeHasWidth,
} from './signalRecipe.js';

const WIDTH_RANGE = { pulse: [0.05, 2], gaussian: [0.05, 1.5], sinc: [0.1, 1.5] };
const colorAt = (index) => LAYER_COLORS[index % LAYER_COLORS.length];

function Slider({ label, hint, value, min, max, step, unit = '', onChange }) {
  return (
    <label className="wave-slider">
      <span>{label}<output>{value}{unit}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

function ShapeIcon({ shape }) {
  const ast = useMemo(() => layerToAst(createLayer('icon', shape, { frequency: 1.5, width: shape === 'sinc' ? 0.5 : 0.8 })), [shape]);
  return <MiniWave ast={ast} width={36} height={18} />;
}

function WaveCard({ layer, index, open, canRemove, onToggle, onChange, onRemove }) {
  const color = colorAt(index);
  const preview = useMemo(() => layerToAst(layer), [layer]);
  const info = SHAPES[layer.shape];
  const set = (field) => (value) => onChange({ ...layer, [field]: value });
  return (
    <li className={`wave-card ${open ? 'is-open' : ''}`} style={{ '--wave-color': color }}>
      <div className="wave-card-head">
        <button type="button" className="wave-card-toggle" aria-expanded={open} onClick={onToggle}>
          <span className="wave-card-preview"><MiniWave ast={preview} color={color} width={60} height={26} /></span>
          <span className="wave-card-name"><strong>Wave {index + 1}</strong><small>{describeLayer(layer)}</small></span>
          <span className="wave-card-chevron" aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
        {canRemove && <button type="button" className="wave-card-remove" onClick={onRemove} aria-label={`Remove wave ${index + 1}`} title="Remove this wave">×</button>}
      </div>
      {open && (
        <div className="wave-card-body">
          <div className="wave-shapes" role="radiogroup" aria-label={`Shape of wave ${index + 1}`}>
            {Object.entries(SHAPES).map(([shape, meta]) => (
              <button key={shape} type="button" role="radio" aria-checked={layer.shape === shape} title={meta.hint} className={layer.shape === shape ? 'is-active' : ''} onClick={() => onChange({ ...layer, shape })}>
                <ShapeIcon shape={shape} /><span>{meta.label}</span>
              </button>
            ))}
          </div>
          <p className="wave-shape-hint">{info.hint}.</p>
          <Slider label="Height" unit="" value={layer.amplitude} min={-2} max={2} step={0.05} onChange={set('amplitude')} hint={layer.amplitude < 0 ? 'A negative height flips the wave upside down.' : undefined} />
          {info.periodic && <Slider label="Frequency" unit=" Hz" value={layer.frequency} min={0.5} max={12} step={0.5} onChange={set('frequency')} hint="How many times it repeats each second." />}
          {shapeHasWidth(layer.shape) && <Slider label="Width" unit=" s" value={layer.width} min={WIDTH_RANGE[layer.shape][0]} max={WIDTH_RANGE[layer.shape][1]} step={0.05} onChange={set('width')} />}
          <Slider label="Delay" unit=" s" value={layer.delay} min={-1} max={1} step={0.05} onChange={set('delay')} hint="Positive values move the wave to the right (later)." />
        </div>
      )}
    </li>
  );
}

export default function BlockEditor({ state, dispatch }) {
  const { recipe } = state;
  const [openRequest, setOpenRequest] = useState(null);
  const apply = (next) => dispatch({ type: 'setRecipe', recipe: next });

  if (!state.recipeInSync) {
    return (
      <div className="wave-builder-note" role="status">
        <strong>This signal wasn’t made from waves.</strong>
        <p>It came from the Formula tab or the Exponential preset, so it can’t be split into simple waves. Building with waves will replace it.</p>
        <button type="button" className="studio-button" onClick={() => apply(recipe)}>Build with waves instead</button>
      </div>
    );
  }

  const openId = openRequest === 'none' ? null : recipe.layers.some(({ id }) => id === openRequest) ? openRequest : recipe.layers[0]?.id;
  const updateLayer = (layer) => apply({ ...recipe, layers: recipe.layers.map((item) => (item.id === layer.id ? layer : item)) });
  const removeLayer = (id) => apply({ ...recipe, layers: recipe.layers.filter((item) => item.id !== id) });
  const addLayer = () => {
    const id = `wave-${recipe.nextId}`;
    const last = recipe.layers.at(-1);
    const frequency = Math.min(12, (last?.frequency ?? 1) * 2);
    apply({ ...recipe, layers: [...recipe.layers, createLayer(id, 'sine', { frequency, amplitude: 0.5 })], nextId: recipe.nextId + 1 });
    setOpenRequest(id);
  };

  return (
    <div className="wave-builder">
      <p className="wave-builder-intro">Build x(t) by adding simple waves together. Each wave below is one term of the sum.</p>
      <p className="wave-equation" aria-label="Your signal is the sum of the waves">
        <span>x(t) =</span>
        {recipe.layers.map((layer, index) => (
          <React.Fragment key={layer.id}>
            {index > 0 && <i>+</i>}
            <b style={{ '--wave-color': colorAt(index) }}>wave {index + 1}</b>
          </React.Fragment>
        ))}
        {recipe.offset !== 0 && <><i>{recipe.offset > 0 ? '+' : '−'}</i><b className="is-plain">{Math.abs(recipe.offset)}</b></>}
      </p>

      <ol className="wave-list">
        {recipe.layers.map((layer, index) => (
          <WaveCard
            key={layer.id}
            layer={layer}
            index={index}
            open={layer.id === openId}
            canRemove={recipe.layers.length > 1}
            onToggle={() => setOpenRequest(layer.id === openId ? 'none' : layer.id)}
            onChange={updateLayer}
            onRemove={() => removeLayer(layer.id)}
          />
        ))}
      </ol>
      <button type="button" className="wave-add" onClick={addLayer} disabled={recipe.layers.length >= MAX_LAYERS}>
        {recipe.layers.length >= MAX_LAYERS ? `Up to ${MAX_LAYERS} waves` : '+ Add another wave'}
      </button>

      <details className="wave-extras">
        <summary>Extras: shift up/down, keep only the middle</summary>
        <Slider label="Shift up / down" unit="" value={recipe.offset} min={-1.5} max={1.5} step={0.05} onChange={(offset) => apply({ ...recipe, offset })} hint="Adds a constant (a DC offset) to the whole signal." />
        <label className="wave-check">
          <input type="checkbox" checked={recipe.windowOn} onChange={(event) => apply({ ...recipe, windowOn: event.target.checked })} />
          Keep only the middle part (set the rest to 0)
        </label>
        {recipe.windowOn && <Slider label="Window width" unit=" s" value={recipe.windowWidth} min={0.1} max={2} step={0.05} onChange={(windowWidth) => apply({ ...recipe, windowWidth })} />}
      </details>

      <div className="wave-templates">
        <span>Or start from an example</span>
        <div>
          {recipeTemplates.map((template) => (
            <button key={template.id} type="button" title={template.hint} onClick={() => { apply(template.build()); setOpenRequest('none'); }}>{template.title}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
