const approvedSignalTopics = new Set(['convolution', 'fourier', 'fourier-series', 'laplace', 'ztransform']);

export function getSignalTopicAdapter(topicId, Simulation) {
  if (!approvedSignalTopics.has(topicId)) throw new Error(`Unknown Signals & Systems topic “${topicId}”.`);
  if (typeof Simulation !== 'function') throw new TypeError(`Simulation component missing for “${topicId}”.`);
  return { topicId, Simulation };
}
