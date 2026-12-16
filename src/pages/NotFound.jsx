import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="not-found page-shell">
      <span className="section-kicker">404 · signal lost</span>
      <h1>This page dropped out of the band.</h1>
      <p>The link may be mistyped or the page may have moved. Pick a subject to keep exploring.</p>
      <div className="not-found-links">
        <Link to="/">Home</Link>
        <Link to="/convolution">Signals &amp; Systems</Link>
        <Link to="/communication">Communication</Link>
        <Link to="/antenna">Antennas</Link>
        <Link to="/playground">Playground</Link>
      </div>
    </section>
  );
}
