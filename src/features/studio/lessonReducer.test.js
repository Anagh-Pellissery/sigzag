import test from 'node:test';
import assert from 'node:assert/strict';

import { createLessonState, lessonReducer } from './lessonReducer.js';

const scenes = [
  { id: 'one', duration: 1000, caption: 'First' },
  { id: 'check', duration: 500, caption: 'Try it', checkpoint: { prompt: 'Change a value' } },
  { id: 'three', duration: 1000, caption: 'Last' },
];

test('lesson play, pause, and elapsed time advance scenes', () => {
  let state = createLessonState(scenes, false);
  state = lessonReducer(state, { type: 'play' });
  state = lessonReducer(state, { type: 'tick', elapsed: 700 });
  assert.equal(state.sceneIndex, 0);
  assert.equal(state.elapsed, 700);
  state = lessonReducer(state, { type: 'tick', elapsed: 400 });
  assert.equal(state.sceneIndex, 1);
  assert.equal(state.elapsed, 100);
  state = lessonReducer(state, { type: 'pause' });
  assert.equal(state.playing, false);
});

test('previous and next clamp to the lesson boundaries', () => {
  let state = createLessonState(scenes, false);
  state = lessonReducer(state, { type: 'previous' });
  assert.equal(state.sceneIndex, 0);
  state = lessonReducer(state, { type: 'next' });
  assert.equal(state.sceneIndex, 1);
  state = lessonReducer(state, { type: 'next' });
  assert.equal(state.sceneIndex, 1, 'checkpoint blocks forward navigation');
});

test('an incomplete checkpoint pauses and cannot be skipped', () => {
  let state = createLessonState(scenes, false);
  state = lessonReducer(state, { type: 'play' });
  state = lessonReducer(state, { type: 'tick', elapsed: 1600 });
  assert.equal(state.sceneIndex, 1);
  assert.equal(state.playing, false);
  state = lessonReducer(state, { type: 'completeCheckpoint' });
  state = lessonReducer(state, { type: 'next' });
  assert.equal(state.sceneIndex, 2);
});

test('final scene completes and replay returns to a clean beginning', () => {
  let state = createLessonState(scenes, false);
  state = lessonReducer(state, { type: 'next' });
  state = lessonReducer(state, { type: 'completeCheckpoint' });
  state = lessonReducer(state, { type: 'next' });
  state = lessonReducer(state, { type: 'play' });
  state = lessonReducer(state, { type: 'tick', elapsed: 1100 });
  assert.equal(state.complete, true);
  assert.equal(state.playing, false);
  state = lessonReducer(state, { type: 'replay' });
  assert.deepEqual(state, createLessonState(scenes, false));
});

test('reduced motion uses discrete navigation instead of timer progress', () => {
  let state = createLessonState(scenes, true);
  state = lessonReducer(state, { type: 'play' });
  state = lessonReducer(state, { type: 'tick', elapsed: 5000 });
  assert.equal(state.sceneIndex, 0);
  assert.equal(state.elapsed, 0);
  assert.equal(state.playing, false);
  assert.equal(lessonReducer(state, { type: 'next' }).sceneIndex, 1);
});
