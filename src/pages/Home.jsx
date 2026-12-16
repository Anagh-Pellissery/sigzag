import React, { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Link } from 'react-router-dom';
import * as THREE from 'three';

const LINES = 16;
const POINTS = 160;

// A slowly moving "waterfall" of sine waves: each row is a higher harmonic, like a spectrum seen from the side.
const WaveField = () => {
  const lines = useMemo(() => Array.from({ length: LINES }, (_, row) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3));
    const material = new THREE.LineBasicMaterial({ color: row % 4 === 0 ? '#9b7bff' : '#00f0ff', transparent: true, opacity: 0.85 - row * 0.045 });
    return new THREE.Line(geometry, material);
  }), []);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    lines.forEach((line, row) => {
      const positions = line.geometry.attributes.position.array;
      const harmonic = 2 * row + 1;
      for (let i = 0; i < POINTS; i += 1) {
        const x = -7 + (14 * i) / (POINTS - 1);
        const y = (1.4 / harmonic) * Math.sin(harmonic * (x * 0.55 - time * 0.6)) * 1.6;
        positions.set([x, y, -row * 0.75], i * 3);
      }
      line.geometry.attributes.position.needsUpdate = true;
    });
  });

  return <group rotation={[0.35, -0.5, 0]} position={[1.5, -0.4, 0]}>{lines.map((line, row) => <primitive key={row} object={line} />)}</group>;
};

const HeroScene = () => (
  <Canvas camera={{ position: [0, 1.5, 9], fov: 45 }} dpr={[1, 2]}>
    <WaveField />
  </Canvas>
);

const icons = {
  signals: <path d="M2 12c2.5-7 5-7 7.5 0s5 7 7.5 0 5-7 5-7" />,
  communication: <><path d="M2 12c1-3 2-3 3 0s2 3 3 0 2-3 3 0 2 3 3 0 2-3 3 0 2 3 3 0" /><path d="M2 7c6-4 14-4 20 0M2 17c6 4 14 4 20 0" strokeDasharray="2 2" /></>,
  antenna: <><path d="M12 22V10" /><path d="M8 22h8" /><path d="M8.5 6.5a5 5 0 0 1 7 0M5.5 3.5a9 9 0 0 1 13 0" /><circle cx="12" cy="10" r="1.2" /></>,
  playground: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" /><circle cx="15" cy="12" r="2" /><circle cx="7" cy="18" r="2" /></>,
};
const SubjectIcon = ({ name }) => <svg className="subject-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;

const Home = () => {
  const signalModules = [
    ['Convolution', '/convolution', 'Watch two signals slide, overlap, and build a new output.'],
    ['Fourier Transform', '/fourier', 'Wrap time around frequency and reveal the tones hidden inside.'],
    ['Fourier Series', '/fourier-series', 'Add harmonics one at a time and watch a square wave appear.'],
    ['Laplace Transform', '/laplace', 'Explore poles, zeros, and stability across the complex s-plane.'],
    ['Z-Transform', '/ztransform', 'See discrete systems and stability on the complex z-plane.'],
  ];

  return (
    <div className="home-page">
      <div className="home-canvas" aria-hidden="true">
        <HeroScene />
      </div>
      <section className="home-hero page-shell">
        <span className="section-kicker">Interactive engineering lab</span>
        <h1>Learn signals by <span>watching them move.</span></h1>
        <p>Animated lessons and live simulators for Signals &amp; Systems, Communication, and Antenna Design. Change a parameter and the waveform, spectrum, or radiation pattern updates in front of you.</p>
        <div className="hero-actions">
          <a className="primary-action" href="#subjects">Explore subjects <span>↓</span></a>
          <Link className="text-action" to="/playground">Create your own signal →</Link>
        </div>
      </section>

      <section className="subject-section page-shell" id="subjects">
        <div className="section-heading-row">
          <div><span className="section-kicker">Choose a subject</span><h2>Three subjects and a playground</h2></div>
          <p>Study how signals behave, how they carry information, and how an antenna sends them into space.</p>
        </div>
        <div className="subject-grid">
          <a className="subject-card glass-panel signal-subject" href="#signals">
            <SubjectIcon name="signals" />
            <h3>Signals &amp; Systems</h3>
            <p>Transforms, convolution, stability, and the mathematical language behind changing signals.</p>
            <span className="subject-link">Explore 5 visualizers →</span>
          </a>
          <Link className="subject-card glass-panel communication-subject" to="/communication">
            <SubjectIcon name="communication" />
            <h3>Principles of Communication</h3>
            <p>Modulation, sidebands, sampling, and noise in five guided chapters for beginners.</p>
            <span className="subject-link">Start the communication path →</span>
          </Link>
          <Link className="subject-card glass-panel antenna-subject" to="/antenna">
            <SubjectIcon name="antenna" />
            <h3>Antenna Design</h3>
            <p>Patterns, S11, patch design, cavity modes, feed networks, arrays, and polarization, from first principles.</p>
            <span className="subject-link">Start the antenna path →</span>
          </Link>
          <Link className="subject-card glass-panel playground-subject" to="/playground">
            <SubjectIcon name="playground" />
            <h3>Signal Playground</h3>
            <p>Build a signal, add processing steps, and compare it before and after each one. Includes six guided experiments.</p>
            <span className="subject-link">Build a signal →</span>
          </Link>
        </div>
      </section>

      <section className="signal-modules page-shell" id="signals">
        <div className="section-heading-row">
          <div><span className="section-kicker">Signals &amp; Systems</span><h2>Five core transforms, visualized</h2></div>
          <p>Each one starts with a short animated lesson, then hands you the controls.</p>
        </div>
        <div className="modules-grid">
          {signalModules.map(([title, path, description], index) => (
            <Link to={path} className="glass-panel module-card" key={path}>
              <span className="module-number">0{index + 1}</span>
              <h3 className="module-title">{title}</h3>
              <p className="module-desc">{description}</p>
              <span className="module-open">Open →</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
