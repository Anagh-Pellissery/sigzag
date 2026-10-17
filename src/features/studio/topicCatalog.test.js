import test from 'node:test';
import assert from 'node:assert/strict';

import { createPlaygroundState } from '../playground/playgroundReducer.js';
import { getTopicDefinition, topics } from './topicCatalog.js';

const expected = [
  ['convolution', '/convolution'],
  ['fourier', '/fourier'],
  ['fourier-series', '/fourier-series'],
  ['laplace', '/laplace'],
  ['ztransform', '/ztransform'],
  ['system', '/communication/lab?chapter=system'],
  ['am', '/communication/lab?chapter=am'],
  ['sidebands', '/communication/lab?chapter=sidebands'],
  ['angle', '/communication/lab?chapter=angle'],
  ['sampling', '/communication/lab?chapter=sampling'],
];

test('catalog contains exactly the ten approved topic ids and stable routes', () => {
  assert.deepEqual(topics.map(({ id, route }) => [id, route]), expected);
});

test('every topic has complete lesson, simulation, explanation, and playground data', () => {
  for (const topic of topics) {
    assert.ok(['signals', 'communication'].includes(topic.subject), topic.id);
    assert.ok(topic.title && topic.summary && topic.simulationKey && topic.formula, topic.id);
    assert.ok(topic.lesson.title && topic.lesson.scenes.length >= 4, topic.id);
    assert.ok(topic.lesson.scenes.every((scene) => scene.id && scene.duration > 0 && scene.caption && scene.visual), topic.id);
    assert.doesNotThrow(() => createPlaygroundState(topic.playgroundStarter), topic.id);
    assert.ok(topic.prompts.length > 0 && topic.relatedConcepts.length > 0, topic.id);
  }
});

test('topic lookup is stable and unknown ids return null', () => {
  assert.equal(getTopicDefinition('am').title, 'Amplitude Modulation');
  assert.equal(getTopicDefinition('not-a-topic'), null);
});
