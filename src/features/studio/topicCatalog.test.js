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
  ['radiation', '/antenna/lab?chapter=radiation'],
  ['line-match', '/antenna/lab?chapter=line-match'],
  ['bandwidth', '/antenna/lab?chapter=bandwidth'],
  ['patch', '/antenna/lab?chapter=patch'],
  ['modes', '/antenna/lab?chapter=modes'],
  ['feed', '/antenna/lab?chapter=feed'],
  ['array', '/antenna/lab?chapter=array'],
  ['polarization', '/antenna/lab?chapter=polarization'],
  ['tuning', '/antenna/lab?chapter=tuning'],
];

test('catalog contains exactly the nineteen approved topic ids and stable routes', () => {
  assert.deepEqual(topics.map(({ id, route }) => [id, route]), expected);
});

test('every topic has complete lesson, simulation, and explanation data', () => {
  for (const topic of topics) {
    assert.ok(['signals', 'communication', 'antenna'].includes(topic.subject), topic.id);
    assert.ok(topic.title && topic.summary && topic.simulationKey && topic.formula, topic.id);
    assert.ok(topic.lesson.title && topic.lesson.scenes.length >= 4, topic.id);
    assert.ok(topic.lesson.scenes.every((scene) => scene.id && scene.duration > 0 && scene.caption && scene.visual), topic.id);
    if (topic.subject === 'antenna') {
      assert.equal(topic.playgroundStarter, null, `${topic.id} has no signal playground`);
      assert.ok(topic.questions.length > 0, topic.id);
    } else {
      assert.doesNotThrow(() => createPlaygroundState(topic.playgroundStarter), topic.id);
    }
    assert.ok(topic.prompts.length > 0 && topic.relatedConcepts.length > 0, topic.id);
  }
});

test('topic lookup is stable and unknown ids return null', () => {
  assert.equal(getTopicDefinition('am').title, 'Amplitude Modulation');
  assert.equal(getTopicDefinition('modes').subject, 'antenna');
  assert.equal(getTopicDefinition('not-a-topic'), null);
});
