import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { getCommunicationChapter } from '../features/communication/chapters';
import CommunicationSystemLab from '../features/communication/CommunicationSystemLab';
import AmplitudeModulationLab from '../features/communication/AmplitudeModulationLab';
import SidebandsLab from '../features/communication/SidebandsLab';
import AngleModulationLab from '../features/communication/AngleModulationLab';
import SamplingNoiseLab from '../features/communication/SamplingNoiseLab';
import LearningStudio from '../features/studio/LearningStudio.jsx';
import { getTopicDefinition } from '../features/studio/topicCatalog.js';

const visualizers = {
  system: CommunicationSystemLab,
  am: AmplitudeModulationLab,
  sidebands: SidebandsLab,
  angle: AngleModulationLab,
  sampling: SamplingNoiseLab,
};

const CommunicationLab = () => {
  const [searchParams] = useSearchParams();
  const chapter = getCommunicationChapter(searchParams.get('chapter'));
  const Visualizer = visualizers[chapter.id] ?? CommunicationSystemLab;
  const topic = getTopicDefinition(chapter.id) ?? getTopicDefinition('system');
  return <LearningStudio key={topic.id} topic={topic} simulation={Visualizer} />;
};

export default CommunicationLab;
