import React, { useEffect, useReducer, useState } from 'react';
import { createLessonState, lessonReducer } from './lessonReducer.js';
import { LessonVisual } from './lessonVisuals.jsx';

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

export default function LessonPlayer({ lesson, initialState, onStateChange, onRequestSimulation }) {
  const reducedMotion = useReducedMotion();
  const [state, dispatch] = useReducer(lessonReducer, lesson.scenes, (scenes) => initialState?.scenes === scenes ? initialState : createLessonState(scenes, reducedMotion));
  const active = state.scenes[state.sceneIndex];
  const checkpointComplete = !active.checkpoint || state.completedCheckpoints.includes(active.id);

  useEffect(() => {
    if (!state.playing) return undefined;
    const timer = window.setInterval(() => dispatch({ type: 'tick', elapsed: 100 }), 100);
    return () => window.clearInterval(timer);
  }, [state.playing]);
  useEffect(() => { onStateChange?.(state); }, [state, onStateChange]);

  const progress = state.complete ? 100 : ((state.sceneIndex + state.elapsed / active.duration) / state.scenes.length) * 100;
  return (
    <section className="lesson-player" aria-labelledby="lesson-player-title">
      <div className="lesson-player-heading">
        <div><span>Animated lesson · {state.sceneIndex + 1}/{state.scenes.length}</span><h2 id="lesson-player-title">{lesson.title}</h2></div>
        <span className="lesson-mode">{reducedMotion ? 'step mode' : state.playing ? 'playing' : 'paused'}</span>
      </div>
      <div className="lesson-progress" aria-label={`${Math.round(progress)} percent complete`}><i style={{ width: `${progress}%` }} /></div>
      <div className="lesson-stage">
        <LessonVisual visual={active.visual} progress={reducedMotion || state.complete ? 1 : Math.min(1, state.elapsed / active.duration)} />
        <div className="lesson-scene-label"><span>{active.visual.label}</span></div>
      </div>
      <div className="lesson-caption" aria-live="polite"><span>{String(state.sceneIndex + 1).padStart(2, '0')}</span><p>{active.caption}</p></div>
      {active.checkpoint && !checkpointComplete && (
        <div className="lesson-checkpoint">
          <div><span>Your checkpoint</span><strong>{active.checkpoint.prompt}</strong></div>
          <div className="checkpoint-actions"><button type="button" onClick={onRequestSimulation}>Open simulation →</button><button type="button" onClick={() => dispatch({ type: 'completeCheckpoint' })}>I tried it ✓</button></div>
        </div>
      )}
      <div className="lesson-controls" aria-label="Lesson playback controls">
        <button type="button" onClick={() => dispatch({ type: 'previous' })} disabled={state.sceneIndex === 0}>← Previous</button>
        {!reducedMotion && <button type="button" className="lesson-play" onClick={() => dispatch({ type: state.playing ? 'pause' : 'play' })}>{state.playing ? 'Pause' : state.complete ? 'Completed' : 'Play'}</button>}
        <button type="button" onClick={() => dispatch({ type: 'next' })} disabled={state.sceneIndex === state.scenes.length - 1 || !checkpointComplete}>Next →</button>
        <button type="button" onClick={() => dispatch({ type: 'replay' })}>↺ Replay</button>
      </div>
    </section>
  );
}
