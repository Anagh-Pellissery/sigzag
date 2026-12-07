import test from 'node:test';
import assert from 'node:assert/strict';

import { ANTENNA_VISUAL_KINDS, antennaChapters, antennaTopics, getAntennaChapter } from './antennaTopics.js';

test('antenna path presents nine chapters in learning order', () => {
  assert.deepEqual(antennaChapters.map(({ id }) => id), ['radiation', 'line-match', 'bandwidth', 'patch', 'modes', 'feed', 'array', 'polarization', 'tuning']);
  assert.deepEqual(antennaChapters.map(({ number }) => number), ['01', '02', '03', '04', '05', '06', '07', '08', '09']);
});

test('every chapter card has copy, pills and a known accent', () => {
  for (const chapter of antennaChapters) {
    assert.ok(chapter.title && chapter.shortTitle && chapter.eyebrow && chapter.outcome, chapter.id);
    assert.ok(chapter.topics.length >= 3, chapter.id);
    assert.ok(['cyan', 'magenta', 'violet', 'amber', 'green'].includes(chapter.accent), chapter.id);
  }
});

test('every lesson scene uses a visual the antenna renderer knows', () => {
  for (const topic of antennaTopics) {
    for (const scene of topic.lesson.scenes) {
      assert.ok(ANTENNA_VISUAL_KINDS.includes(scene.visual.kind), `${topic.id}/${scene.id}: ${scene.visual.kind}`);
      assert.ok(scene.visual.label, `${topic.id}/${scene.id} needs a label`);
    }
    assert.equal(topic.lesson.scenes.filter((scene) => scene.checkpoint).length, 1, `${topic.id} has one checkpoint`);
  }
});

test('every chapter answers at least four questions in full sentences', () => {
  for (const topic of antennaTopics) {
    assert.ok(topic.questions.length >= 4, topic.id);
    for (const item of topic.questions) {
      assert.ok(item.q.endsWith('?'), `${topic.id}: ${item.q}`);
      assert.ok(item.a.length > 80, `${topic.id}: ${item.q}`);
    }
  }
});

test('getAntennaChapter returns a match and falls back to the first chapter', () => {
  assert.equal(getAntennaChapter('modes').title, 'Cavity Modes & Shorting Pins');
  assert.equal(getAntennaChapter('unknown').id, 'radiation');
  assert.equal(getAntennaChapter().id, 'radiation');
});
