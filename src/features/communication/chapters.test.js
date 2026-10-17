import test from 'node:test';
import assert from 'node:assert/strict';

import { communicationChapters, getCommunicationChapter } from './chapters.js';

test('communicationChapters presents the five approved chapters in learning order', () => {
  assert.deepEqual(
    communicationChapters.map(({ id }) => id),
    ['system', 'am', 'sidebands', 'angle', 'sampling'],
  );
});

test('getCommunicationChapter returns a matching chapter', () => {
  assert.equal(getCommunicationChapter('angle').title, 'Angle Modulation');
});

test('getCommunicationChapter falls back to the system overview for invalid input', () => {
  assert.equal(getCommunicationChapter('unknown').id, 'system');
  assert.equal(getCommunicationChapter().id, 'system');
});
