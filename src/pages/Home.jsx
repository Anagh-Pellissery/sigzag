import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { Link } from 'react-router-dom';

const MathEntity = () => {
  const meshRef = useRef();
  
  useFrame((state, delta) => {
    meshRef.current.rotation.x += delta * 0.2;
    meshRef.current.rotation.y += delta * 0.3;
  });

  return (
    <mesh ref={meshRef}>
      <torusKnotGeometry args={[2, 0.4, 128, 32]} />
      <meshStandardMaterial color="#00f0ff" wireframe />
    </mesh>
  );
};

const HeroScene = () => {
  return (
    <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 10]} intensity={1} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <MathEntity />
      <OrbitControls autoRotate autoRotateSpeed={0.5} enableZoom={false} />
    </Canvas>
  );
};

const Home = () => {
  const signalModules = [
    ['Convolution', '/convolution', 'Watch two signals slide, overlap, and build a new output.'],
    ['Fourier Transform', '/fourier', 'Wrap time around frequency and reveal the tones hidden inside.'],
    ['Fourier Series', '/fourier-series', 'Stack harmonics until they reconstruct square and sawtooth waves.'],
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
        <h1>Don’t just solve signals.<br /><span>See them think.</span></h1>
        <p>Play with the mathematics behind signals, systems, communication, and antennas—then watch every parameter change become visible.</p>
        <div className="hero-actions">
          <a className="primary-action" href="#subjects">Explore subjects <span>↓</span></a>
          <Link className="text-action" to="/playground">Create your own signal →</Link>
        </div>
      </section>

      <section className="subject-section page-shell" id="subjects">
        <div className="section-heading-row">
          <div><span className="section-kicker">Choose a subject</span><h2>Three subjects, one visual lab</h2></div>
          <p>Study how signals behave, how they carry information, and how an antenna sends them into space.</p>
        </div>
        <div className="subject-grid">
          <a className="subject-card glass-panel signal-subject" href="#signals">
            <span className="subject-index">01</span>
            <div className="subject-symbol">∿</div>
            <h3>Signals &amp; Systems</h3>
            <p>Transforms, convolution, stability, and the mathematical language behind changing signals.</p>
            <span className="subject-link">Explore 5 visualizers →</span>
          </a>
          <Link className="subject-card glass-panel communication-subject" to="/communication">
            <span className="subject-index">02</span>
            <div className="subject-symbol">⌁</div>
            <h3>Principles of Communication</h3>
            <p>Modulation, sidebands, sampling, and noise—built as a guided beginner journey.</p>
            <span className="subject-link">Begin the new path →</span>
          </Link>
          <Link className="subject-card glass-panel antenna-subject" to="/antenna">
            <span className="subject-index">03</span>
            <div className="subject-symbol">⟟</div>
            <h3>Antenna Design</h3>
            <p>Patterns, S11, patch design, cavity modes, feed networks, arrays, and polarization, from first principles.</p>
            <span className="subject-link">Start the antenna path →</span>
          </Link>
          <Link className="subject-card glass-panel playground-subject" to="/playground">
            <span className="subject-index">04</span>
            <div className="subject-symbol">ƒ</div>
            <h3>Signal Playground</h3>
            <p>Choose a preset, connect visual operations, or write a safe formula and compare every transformation.</p>
            <span className="subject-link">Build a signal →</span>
          </Link>
        </div>
      </section>

      <section className="signal-modules page-shell" id="signals">
        <div className="section-heading-row">
          <div><span className="section-kicker">Signals &amp; Systems</span><h2>Your original visual lab</h2></div>
          <p>Five interactive spaces for the core transforms and operations.</p>
        </div>
        <div className="modules-grid">
          {signalModules.map(([title, path, description], index) => (
            <Link to={path} className="glass-panel module-card" key={path}>
              <span className="module-number">0{index + 1}</span>
              <h3 className="module-title">{title}</h3>
              <p className="module-desc">{description}</p>
              <span className="module-open">Open visualizer ↗</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
