import React from 'react';

export const RangeControl = ({ label, value, min, max, step, unit = '', onChange, hint }) => {
  const id = `control-${label.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`;
  return (
    <label className="lab-control" htmlFor={id}>
      <span className="lab-control-heading">
        <span>{label}</span>
        <strong>{value}{unit}</strong>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
};

export const SegmentedControl = ({ label, value, options, onChange }) => (
  <fieldset className="segmented-control">
    <legend>{label}</legend>
    <div>
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          className={value === option.value ? 'is-active' : ''}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </fieldset>
);

export const StatusPill = ({ tone = 'cyan', children }) => (
  <span className={`status-pill tone-${tone}`}><i />{children}</span>
);

export const LabFrame = ({ stage, controls, status, title, description, formula, prompt, note }) => (
  <div className="lab-grid">
    <section className="lab-stage glass-panel">
      <div className="lab-stage-top">
        <div><span className="lab-overline">Interactive visual</span><h2>{title}</h2></div>
        {status}
      </div>
      {stage}
    </section>
    <aside className="lab-sidebar">
      <section className="lab-controls-card glass-panel">
        <div className="lab-card-title"><span>Controls</span><small>change one thing</small></div>
        {controls}
      </section>
      <section className="explain-card glass-panel">
        <span className="lab-overline">What you’re seeing</span>
        <p>{description}</p>
        <div className="formula-card"><span>Key relationship</span><strong>{formula}</strong></div>
        <div className="try-card"><span>Try this</span><p>{prompt}</p></div>
        {note && <p className="live-note">{note}</p>}
      </section>
    </aside>
  </div>
);
