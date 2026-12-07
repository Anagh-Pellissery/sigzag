import React, { useEffect, useRef } from 'react';

export default function UnderstandDrawer({ topic, open, onClose, triggerRef }) {
  const drawerRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        triggerRef.current?.focus();
      }
      if (event.key === 'Tab' && drawerRef.current) {
        const focusable = [...drawerRef.current.querySelectorAll('button, a, [tabindex]:not([tabindex="-1"])')];
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, triggerRef]);

  if (!open) return null;
  return (
    <div className="understand-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { onClose(); triggerRef.current?.focus(); } }}>
      <aside className="understand-drawer glass-panel" ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="understand-title">
        <div className="understand-heading">
          <div><span>Understand</span><h2 id="understand-title">Connect the idea</h2></div>
          <button ref={closeRef} type="button" onClick={() => { onClose(); triggerRef.current?.focus(); }} aria-label="Close explanation">×</button>
        </div>
        <p>{topic.summary}</p>
        <div className="understand-formula"><span>Key relationship</span><strong>{topic.formula}</strong></div>
        {topic.questions?.length > 0 && (
          <section><span>Questions this chapter answers</span><dl className="understand-questions">{topic.questions.map((item) => <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>)}</dl></section>
        )}
        <section><span>Try next</span><ul>{topic.prompts.map((prompt) => <li key={prompt}>{prompt}</li>)}</ul></section>
        <section><span>Related concepts</span><div className="topic-pills">{topic.relatedConcepts.map((concept) => <span key={concept}>{concept}</span>)}</div></section>
      </aside>
    </div>
  );
}
