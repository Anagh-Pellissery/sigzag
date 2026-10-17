import React from 'react';
import LearningStudio from './LearningStudio.jsx';
import { getTopicDefinition } from './topicCatalog.js';
import { getSignalTopicAdapter } from './signalTopicAdapters.js';

export default function SignalsStudioPage({ topicId, Simulation }) {
  const adapter = getSignalTopicAdapter(topicId, Simulation);
  const topic = getTopicDefinition(adapter.topicId);
  const StudioSimulation = () => <div className="legacy-simulation"><adapter.Simulation /></div>;
  return <LearningStudio topic={topic} simulation={StudioSimulation} />;
}
