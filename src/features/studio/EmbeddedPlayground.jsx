import React from 'react';
import Playground from '../../pages/Playground.jsx';

export default function EmbeddedPlayground({ topic }) {
  return <Playground key={topic.id} starter={topic.playgroundStarter} embedded />;
}
