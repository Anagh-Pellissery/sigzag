import React from 'react';
import { Link } from 'react-router-dom';
import { communicationChapters } from '../features/communication/chapters';

const chain = [
  { label: 'Message', detail: 'voice · image · data' },
  { label: 'Transmitter', detail: 'encode + modulate' },
  { label: 'Channel', detail: 'carry + add noise' },
  { label: 'Receiver', detail: 'detect + decode' },
  { label: 'Meaning', detail: 'recover the idea' },
];

const CommunicationHome = () => (
  <div className="communication-home page-shell">
    <section className="communication-hero">
      <div className="hero-copy-block">
        <span className="section-kicker">Principles of Communication</span>
        <h1>See how information <span>travels.</span></h1>
        <p>
          Move beyond memorized formulas. Shape carriers, reveal sidebands, add noise,
          and sample signals until every idea becomes something you can see.
        </p>
        <div className="hero-actions">
          <Link className="primary-action" to="/communication/lab?chapter=system">Start the guided lab <span>→</span></Link>
          <Link className="text-action" to="/playground">Open signal playground</Link>
          <a className="text-action" href="#chapters">Browse chapters</a>
        </div>
      </div>

      <div className="transmission-orbit glass-panel" aria-label="Animated communication system overview">
        <div className="orbit-grid" />
        <div className="orbit-wave orbit-wave-one" />
        <div className="orbit-wave orbit-wave-two" />
        <div className="orbit-core">
          <span>m(t)</span>
          <strong>message</strong>
        </div>
        <div className="orbit-chip chip-top">modulate</div>
        <div className="orbit-chip chip-right">transmit</div>
        <div className="orbit-chip chip-bottom">detect</div>
      </div>
    </section>

    <section className="signal-chain-section" aria-labelledby="chain-heading">
      <div className="section-heading-row">
        <div>
          <span className="section-kicker">The big picture</span>
          <h2 id="chain-heading">One message, five transformations</h2>
        </div>
        <p>Every chapter zooms into one part of this journey.</p>
      </div>
      <div className="signal-chain glass-panel">
        {chain.map((item, index) => (
          <React.Fragment key={item.label}>
            <div className={`chain-node ${item.label === 'Channel' ? 'is-channel' : ''}`}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{item.label}</strong>
              <small>{item.detail}</small>
            </div>
            {index < chain.length - 1 && <div className="chain-connector" aria-hidden="true"><i /></div>}
          </React.Fragment>
        ))}
      </div>
    </section>

    <section className="chapter-section" id="chapters" aria-labelledby="chapters-heading">
      <div className="section-heading-row">
        <div>
          <span className="section-kicker">Guided path</span>
          <h2 id="chapters-heading">Build intuition, chapter by chapter</h2>
        </div>
        <p>Start anywhere. The sequence moves from analog foundations to digital signals.</p>
      </div>
      <div className="chapter-grid">
        {communicationChapters.map((chapter) => (
          <Link
            key={chapter.id}
            className={`chapter-card glass-panel accent-${chapter.accent}`}
            to={`/communication/lab?chapter=${chapter.id}`}
          >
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

export default CommunicationHome;
