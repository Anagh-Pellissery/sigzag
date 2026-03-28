import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import * as THREE from 'three';

const FourierSeriesVisualizer = ({ harmonics, signalType, amplitude, frequency }) => {
  // Generate the signal approximation based on harmonics
  const points = useMemo(() => {
    const pts = [];
    for (let t = -5; t <= 5; t += 0.05) {
      let y = 0;
      if (signalType === 'square') {
        for (let k = 1; k <= harmonics; k += 2) {
          y += (4 / Math.PI) * (1 / k) * Math.sin(k * Math.PI * frequency * t);
        }
      } else if (signalType === 'sawtooth') {
        for (let k = 1; k <= harmonics; k++) {
          y += (2 / Math.PI) * (Math.pow(-1, k+1) / k) * Math.sin(k * Math.PI * frequency * t);
        }
      }
      pts.push(new THREE.Vector3(t, amplitude * y, 0));
    }
    return pts;
  }, [harmonics, signalType, amplitude, frequency]);

  // Generate target ideal signal
  const idealPoints = useMemo(() => {
    const pts = [];
    for (let t = -5; t <= 5; t += 0.01) {
      let y = 0;
      if (signalType === 'square') {
        y = Math.sin(Math.PI * frequency * t) >= 0 ? 1 : -1;
      } else if (signalType === 'sawtooth') {
        // Simple sawtooth with period 2
        const ft = frequency * t;
        y = ft - 2 * Math.floor((ft + 1) / 2);
      }
      pts.push(new THREE.Vector3(t, amplitude * y, -0.1));
    }
    return pts;
  }, [signalType, amplitude, frequency]);

  return (
    <group>
      <gridHelper args={[20, 20, 0xffffff, 0x444444]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.2]} />
      <Line points={idealPoints} color="#444444" lineWidth={2} />
      <Line points={points} color="#00f0ff" lineWidth={4} />
      <Text position={[4, 2, 0]} color="#00f0ff" fontSize={0.5}>N = {harmonics}</Text>
    </group>
  );
};

const FourierSeries = () => {
  const [harmonics, setHarmonics] = useState(1);
  const [signalType, setSignalType] = useState('square');
  const [amplitude, setAmplitude] = useState(1);
  const [frequency, setFrequency] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const reqRef = useRef();

  useEffect(() => {
    if (isPlaying) {
      let lastTime = performance.now();
      const animate = (time) => {
        const delta = time - lastTime;
        if (delta > 200) { // Increment every 200ms
            lastTime = time;
            setHarmonics((prev) => {
                const next = prev + (signalType === 'square' ? 2 : 1);
                return next > 30 ? 1 : next;
            });
        }
        reqRef.current = requestAnimationFrame(animate);
      };
      reqRef.current = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(reqRef.current);
    }
  }, [isPlaying, signalType]);

  return (
    <>
      <div className="canvas-container">
        <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <FourierSeriesVisualizer harmonics={harmonics} signalType={signalType} amplitude={amplitude} frequency={frequency} />
          <OrbitControls />
        </Canvas>
      </div>

      <div className="ui-overlay ui-content">
        <div style={{ padding: '2rem', pointerEvents: 'none' }}>
          <h1 className="hero-title" style={{ fontSize: '2.5rem', textAlign: 'left', marginBottom: '0.5rem' }}>Fourier Series</h1>
          <p className="hero-subtitle" style={{ textAlign: 'left', margin: 0 }}>Reconstruct periodic signals using sums of sines and cosines.</p>
        </div>
        
        <div className="controls-panel glass-panel" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
          <div className="control-group">
            <span className="control-label">Signal Type</span>
            <select style={{background: 'transparent', color: '#fff', border: '1px solid #444', padding: '5px'}} value={signalType} onChange={(e) => {setSignalType(e.target.value); setHarmonics(1);}}>
              <option value="square">Square Wave</option>
              <option value="sawtooth">Sawtooth Wave</option>
            </select>
          </div>
          <div className="control-group">
            <span className="control-label">Amplitude: {amplitude.toFixed(1)}</span>
            <input type="range" min="0.1" max="5" step="0.1" value={amplitude} onChange={(e) => setAmplitude(parseFloat(e.target.value))} />
          </div>
          <div className="control-group">
            <span className="control-label">Freq Mult: {frequency.toFixed(1)}x</span>
            <input type="range" min="0.2" max="5" step="0.2" value={frequency} onChange={(e) => setFrequency(parseFloat(e.target.value))} />
          </div>
          <div className="control-group">
            <span className="control-label">Harmonics (N: {harmonics})</span>
            <input 
              type="range" 
              min="1" max="50" step={signalType === 'square' ? 2 : 1}
              value={harmonics} 
              onChange={(e) => setHarmonics(parseInt(e.target.value))} 
            />
          </div>
          <button className="btn" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button className="btn" onClick={() => setHarmonics(5)}>Set N=5</button>
          <button className="btn" onClick={() => setHarmonics(30)}>Set N=30</button>
        </div>
      </div>
    </>
  );
};

export default FourierSeries;
