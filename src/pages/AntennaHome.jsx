import React from 'react';
import { Link } from 'react-router-dom';
import { antennaChapters } from '../features/antenna/antennaTopics';

const chain = [
  { label: 'Feed line', detail: 'carry power at 50 Ω' },
  { label: 'Match', detail: 'cancel the reflection' },
  { label: 'Resonate', detail: 'build a standing wave' },
  { label: 'Radiate', detail: 'launch it into space' },
  { label: 'Combine', detail: 'add elements, shape the beam' },
];

const AntennaHome = () => (
  <div className="communication-home antenna-home page-shell">
    <section className="communication-hero">
      <div className="hero-copy-block">
        <span className="section-kicker">Antenna Design</span>
        <h1>See how a circuit becomes a <span>wave.</span></h1>
        <p>
          Start from a 50 Ω line and end with a steered beam. Size a patch, read its S11,
          look at the modes under the metal, and find out why each dimension matters.
        </p>
        <div className="hero-actions">
          <Link className="primary-action" to="/antenna/lab?chapter=radiation">Start the guided path <span>→</span></Link>
          <Link className="text-action" to="/antenna/lab?chapter=patch&mode=simulate">Open the patch designer</Link>
          <a className="text-action" href="#chapters">Browse chapters</a>
        </div>
      </div>

      <div className="transmission-orbit glass-panel" aria-label="Animated overview of a patch antenna radiating">
        <div className="orbit-grid" />
        <div className="orbit-wave orbit-wave-one" />
        <div className="orbit-wave orbit-wave-two" />
        <div className="orbit-core antenna-core">
          <span>λ/2</span>
          <strong>patch</strong>
        </div>
        <div className="orbit-chip chip-top">match</div>
        <div className="orbit-chip chip-right">radiate</div>
        <div className="orbit-chip chip-bottom">combine</div>
      </div>
    </section>

    <section className="signal-chain-section" aria-labelledby="antenna-chain-heading">
      <div className="section-heading-row">
        <div>
          <span className="section-kicker">The big picture</span>
          <h2 id="antenna-chain-heading">From the port to the far field</h2>
        </div>
        <p>Every chapter zooms into one step of this path.</p>
      </div>
      <div className="signal-chain glass-panel">
        {chain.map((item, index) => (
          <React.Fragment key={item.label}>
            <div className="chain-node">
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{item.label}</strong>
              <small>{item.detail}</small>
            </div>
            {index < chain.length - 1 && <div className="chain-connector" aria-hidden="true"><i /></div>}
          </React.Fragment>
        ))}
      </div>
    </section>

    <section className="chapter-section" id="chapters" aria-labelledby="antenna-chapters-heading">
      <div className="section-heading-row">
        <div>
          <span className="section-kicker">Guided path</span>
          <h2 id="antenna-chapters-heading">Nine chapters, one antenna</h2>
        </div>
        <p>Built around a 9.5 GHz patch on polyimide. Each chapter answers the questions that come up while designing it.</p>
      </div>
      <div className="chapter-grid">
        {antennaChapters.map((chapter) => (
          <Link key={chapter.id} className={`chapter-card glass-panel accent-${chapter.accent}`} to={`/antenna/lab?chapter=${chapter.id}`}>
            <div className="chapter-card-top">
              <span className="chapter-number">{chapter.number}</span>
              <span className="chapter-arrow">↗</span>
            </div>
            <span className="chapter-eyebrow">{chapter.eyebrow}</span>
            <h3>{chapter.title}</h3>
            <p>{chapter.outcome}</p>
            <div className="topic-pills">
              {chapter.topics.map((topic) => <span key={topic}>{topic}</span>)}
            </div>
          </Link>
        ))}
      </div>
    </section>
  </div>
);

export default AntennaHome;
