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
  return (
    <>
      <div className="canvas-container">
        <HeroScene />
      </div>
      <div className="ui-overlay hero-page">
        <h1 className="hero-title ui-content">Master Signals & Systems</h1>
        <p className="hero-subtitle ui-content">
          Interactive 3D visualizations for college students to intuit mathematically rigorous concepts like Convolution and Fourier Transforms.
        </p>
        
        <div className="modules-grid ui-content">
          <Link to="/convolution" className="glass-panel module-card">
            <h2 className="module-title">Convolution</h2>
            <p className="module-desc">Watch two signals slide and multiply over time to intuitively understand continuous convolution.</p>
          </Link>
          
          <Link to="/fourier" className="glass-panel module-card">
            <h2 className="module-title">Fourier Transform</h2>
            <p className="module-desc">See the time domain wrap around the frequency axis in 3D to reveal frequency components.</p>
          </Link>
          
          <Link to="/fourier-series" className="glass-panel module-card">
            <h2 className="module-title">Fourier Series</h2>
            <p className="module-desc">Visualize how summing individual sine and cosine waves (harmonics) reconstructs any periodic signal.</p>
          </Link>

          <Link to="/laplace" className="glass-panel module-card">
            <h2 className="module-title">Laplace Transform</h2>
            <p className="module-desc">Explore the complex s-plane to see how system stability maps to 3D surface poles and zeros.</p>
          </Link>

          <Link to="/ztransform" className="glass-panel module-card">
            <h2 className="module-title">Z-Transform</h2>
            <p className="module-desc">Examine discrete systems on the complex z-plane and how the unit circle defines stability.</p>
          </Link>
        </div>
      </div>
    </>
  );
};

export default Home;
