import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAntennaChapter } from '../features/antenna/antennaTopics';
import RadiationPatternLab from '../features/antenna/RadiationPatternLab';
import LineMatchLab from '../features/antenna/LineMatchLab';
import BandwidthLab from '../features/antenna/BandwidthLab';
import PatchDesignLab from '../features/antenna/PatchDesignLab';
import CavityModesLab from '../features/antenna/CavityModesLab';
import FeedNetworkLab from '../features/antenna/FeedNetworkLab';
import ArrayLab from '../features/antenna/ArrayLab';
import PolarizationLab from '../features/antenna/PolarizationLab';
import OptimizerLab from '../features/antenna/OptimizerLab';
import LearningStudio from '../features/studio/LearningStudio.jsx';
import { getTopicDefinition } from '../features/studio/topicCatalog.js';

const visualizers = {
  radiation: RadiationPatternLab,
  'line-match': LineMatchLab,
  bandwidth: BandwidthLab,
  patch: PatchDesignLab,
  modes: CavityModesLab,
  feed: FeedNetworkLab,
  array: ArrayLab,
  polarization: PolarizationLab,
  tuning: OptimizerLab,
};

const AntennaLab = () => {
  const [searchParams] = useSearchParams();
  const chapter = getAntennaChapter(searchParams.get('chapter'));
  const topic = getTopicDefinition(chapter.id);
  return <LearningStudio key={topic.id} topic={topic} simulation={visualizers[chapter.id]} />;
};

export default AntennaLab;
