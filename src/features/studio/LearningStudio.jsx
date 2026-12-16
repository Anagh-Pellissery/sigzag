import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import LessonPlayer from './LessonPlayer.jsx';
import EmbeddedPlayground from './EmbeddedPlayground.jsx';
import StudioControls from './StudioControls.jsx';
import UnderstandDrawer from './UnderstandDrawer.jsx';
import { topics } from './topicCatalog.js';

const subjects = {
  signals: { home: '/#signals', label: 'Signals & Systems', kicker: 'Signals & Systems', end: { to: '/playground', label: 'Open Playground' } },
  communication: { home: '/communication', label: 'Communication path', kicker: 'Principles of Communication', end: { to: '/playground', label: 'Open Playground' } },
  antenna: { home: '/antenna', label: 'Antenna Design', kicker: 'Antenna Design', end: { to: '/antenna', label: 'Back to the antenna path' } },
};

export default function LearningStudio({ topic, simulation }) {
  const [searchParams] = useSearchParams();
  const hasPlayground = Boolean(topic.playgroundStarter);
  const requestedMode = searchParams.get('mode');
  const [mode, setMode] = useState(requestedMode === 'simulate' || (requestedMode === 'playground' && hasPlayground) ? requestedMode : 'learn');
  const subject = subjects[topic.subject] ?? subjects.signals;
  const [understandOpen, setUnderstandOpen] = useState(false);
  const [lessonProgress, setLessonProgress] = useState(null);
  const headingRef = useRef(null);
  const understandTriggerRef = useRef(null);
  const Simulation = simulation;
  const subjectTopics = topics.filter((item) => item.subject === topic.subject);
  const index = subjectTopics.findIndex((item) => item.id === topic.id);
  const previous = index > 0 ? subjectTopics[index - 1] : null;
  const next = index < subjectTopics.length - 1 ? subjectTopics[index + 1] : null;

  useEffect(() => { headingRef.current?.focus(); }, [mode]);
  const closeUnderstand = useCallback(() => setUnderstandOpen(false), []);

  return (
    <div className={`learning-studio studio-${topic.subject}`}>
      <header className="studio-header page-shell">
        <Link className="lab-back" to={subject.home}>← <span>{subject.label}</span></Link>
        <div className="studio-title-row">
          <div><span className="section-kicker">{subject.kicker}</span><h1>{topic.title}</h1><p>{topic.summary}</p></div>
          <span className="studio-progress">{String(index + 1).padStart(2, '0')} / {String(subjectTopics.length).padStart(2, '0')}</span>
        </div>
        <nav className="chapter-tabs" aria-label={`${subject.label} topics`}>
          {subjectTopics.map((item, topicIndex) => <Link key={item.id} to={item.route} className={item.id === topic.id ? 'is-active' : ''} aria-current={item.id === topic.id ? 'page' : undefined}><span>{String(topicIndex + 1).padStart(2, '0')}</span>{item.shortTitle}</Link>)}
        </nav>
      </header>

      <div className="studio-main page-shell">
        <StudioControls mode={mode} onModeChange={setMode} onOpenUnderstand={() => setUnderstandOpen(true)} understandButtonRef={understandTriggerRef} hasPlayground={hasPlayground} />
        <section className="studio-stage glass-panel">
          <h2 className="sr-only" tabIndex="-1" ref={headingRef}>{mode === 'learn' ? 'Learn' : mode === 'simulate' ? 'Simulate' : 'Your Turn'}: {topic.title}</h2>
          {mode === 'learn' && <LessonPlayer key={`${topic.id}-lesson`} lesson={topic.lesson} initialState={lessonProgress} onStateChange={setLessonProgress} onRequestSimulation={() => setMode('simulate')} />}
          {mode === 'simulate' && <Simulation />}
          {mode === 'playground' && hasPlayground && <EmbeddedPlayground topic={topic} />}
        </section>
        <nav className="studio-sequence" aria-label="Previous and next topic">
          {previous ? <Link to={previous.route}>← <span><small>Previous</small>{previous.title}</span></Link> : <span />}
          {next ? <Link to={next.route}><span><small>Next</small>{next.title}</span> →</Link> : <Link to={subject.end.to}><span><small>Continue</small>{subject.end.label}</span> →</Link>}
        </nav>
      </div>
      <UnderstandDrawer topic={topic} open={understandOpen} onClose={closeUnderstand} triggerRef={understandTriggerRef} />
    </div>
  );
}
