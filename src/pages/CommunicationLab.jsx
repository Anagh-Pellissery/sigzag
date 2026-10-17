import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { communicationChapters, getCommunicationChapter } from '../features/communication/chapters';
import CommunicationSystemLab from '../features/communication/CommunicationSystemLab';
import AmplitudeModulationLab from '../features/communication/AmplitudeModulationLab';
import SidebandsLab from '../features/communication/SidebandsLab';
import AngleModulationLab from '../features/communication/AngleModulationLab';
import SamplingNoiseLab from '../features/communication/SamplingNoiseLab';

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

  return (
    <div className={`communication-lab accent-${chapter.accent}`}>
      <header className="lab-header page-shell">
        <Link to="/communication" className="lab-back">← <span>Communication path</span></Link>
        <div className="lab-title-row">
          <div>
            <span className="section-kicker">Chapter {chapter.number}</span>
            <h1>{chapter.title}</h1>
            <p>{chapter.outcome}</p>
          </div>
          <span className="lab-progress">{chapter.number} / 05</span>
        </div>
        <nav className="chapter-tabs" aria-label="Communication chapters">
          {communicationChapters.map((item) => (
            <Link
              key={item.id}
              to={`/communication/lab?chapter=${item.id}`}
              className={item.id === chapter.id ? 'is-active' : ''}
              aria-current={item.id === chapter.id ? 'page' : undefined}
            >
              <span>{item.number}</span>{item.shortTitle}
            </Link>
          ))}
        </nav>
      </header>
      <main className="page-shell lab-main">
        <Visualizer />
      </main>
    </div>
  );
};

export default CommunicationLab;
