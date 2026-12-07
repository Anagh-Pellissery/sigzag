import React from 'react';

const modes = [
  ['learn', 'Learn', '▶'],
  ['simulate', 'Simulate', '⌁'],
  ['playground', 'Your Turn', '✦'],
];

export default function StudioControls({ mode, onModeChange, onOpenUnderstand, understandButtonRef, hasPlayground = true }) {
  return (
    <div className="studio-mode-controls">
      <div className="studio-mode-tabs" role="tablist" aria-label="Learning modes">
        {modes.filter(([value]) => hasPlayground || value !== 'playground').map(([value, label, icon]) => (
          <button key={value} type="button" role="tab" aria-selected={mode === value} className={mode === value ? 'is-active' : ''} onClick={() => onModeChange(value)}>
            <span aria-hidden="true">{icon}</span><strong>{label}</strong>
          </button>
        ))}
      </div>
      <button ref={understandButtonRef} type="button" className="understand-trigger" onClick={onOpenUnderstand}><span>?</span> Understand</button>
    </div>
  );
}
