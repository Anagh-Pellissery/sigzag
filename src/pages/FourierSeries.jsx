import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import { sceneFont } from '../features/studio/sceneFont.js';
import * as THREE from 'three';
import SignalsStudioPage from '../features/studio/SignalsStudioPage.jsx';

const MouseRotationGroup = ({ children }) => {
  const groupRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const targetX = state.pointer.y * Math.PI * 0.1;
    const targetY = state.pointer.x * Math.PI * 0.2;
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.05;
    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.05;
  });
  return <group ref={groupRef}>{children}</group>;
};

const FourierSeriesVisualizer = ({ harmonics, signalType, amplitude, frequency, viewMode }) => {
  // Reconstructed waveform points at Z=0
  const points = useMemo(() => {
    const pts = [];
    for (let t = -5; t <= 5; t += 0.03) {
      let y = 0;
      if (signalType === 'square') {
        for (let k = 1; k <= harmonics; k += 2) {
          y += (4 / Math.PI) * (1 / k) * Math.sin(k * Math.PI * frequency * t);
        }
      } else if (signalType === 'sawtooth') {
        for (let k = 1; k <= harmonics; k++) {
          y += (2 / Math.PI) * (Math.pow(-1, k + 1) / k) * Math.sin(k * Math.PI * frequency * t);
        }
      } else if (signalType === 'triangle') {
        for (let k = 1; k <= harmonics; k += 2) {
          const sign = Math.pow(-1, (k - 1) / 2);
          y += (8 / (Math.PI * Math.PI)) * (sign / (k * k)) * Math.sin(k * Math.PI * frequency * t);
        }
      }
      pts.push(new THREE.Vector3(t, amplitude * y, 0));
    }
    return pts;
  }, [harmonics, signalType, amplitude, frequency]);

  // Target ideal waveform
  const idealPoints = useMemo(() => {
    const pts = [];
    for (let t = -5; t <= 5; t += 0.01) {
      let y = 0;
      if (signalType === 'square') {
        y = Math.sin(Math.PI * frequency * t) >= 0 ? 1 : -1;
      } else if (signalType === 'sawtooth') {
        const ft = frequency * t;
        y = ft - 2 * Math.floor((ft + 1) / 2);
      } else if (signalType === 'triangle') {
        const ft = frequency * t;
        y = 2 * Math.abs(2 * (ft/2 - Math.floor(ft/2 + 0.5))) - 1;
      }
      pts.push(new THREE.Vector3(t, amplitude * y, -0.05));
    }
    return pts;
  }, [signalType, amplitude, frequency]);

  // Individual harmonic lines spaced along Z-axis for 3D Waterfall view
  const harmonicLines = useMemo(() => {
    if (viewMode !== 'waterfall') return [];

    const lines = [];
    const maxH = Math.min(harmonics, 15);
    const step = (signalType === 'square' || signalType === 'triangle') ? 2 : 1;

    for (let k = 1, idx = 0; k <= maxH; k += step, idx++) {
      const hPts = [];
      const zOffset = -(idx + 1) * 0.4;

      for (let t = -5; t <= 5; t += 0.05) {
        let amp_k = 0;
        if (signalType === 'square') {
          amp_k = (4 / Math.PI) * (1 / k);
        } else if (signalType === 'sawtooth') {
          amp_k = (2 / Math.PI) * (Math.pow(-1, k + 1) / k);
        } else if (signalType === 'triangle') {
          amp_k = (8 / (Math.PI * Math.PI)) * (Math.pow(-1, (k - 1) / 2) / (k * k));
        }
        const y_k = amp_k * Math.sin(k * Math.PI * frequency * t);
        hPts.push(new THREE.Vector3(t, amplitude * y_k, zOffset));
      }
      lines.push({ k, points: hPts, zOffset });
    }
    return lines;
  }, [harmonics, signalType, amplitude, frequency, viewMode]);

  return (
    <group>
      <gridHelper args={[20, 20, 0x00f0ff, 0x333333]} position={[0, 0, -1]} />

      {/* Target Ideal Wave (Dashed dark line) */}
      <Line points={idealPoints} color="#555555" lineWidth={2} dashed dashScale={10} />

      {/* Main Reconstructed Sum Wave at Z=0 */}
      <Line points={points} color="#00f0ff" lineWidth={4} />

      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 2.4, 0]} anchorX="center" color="#00f0ff" fontSize={0.4}>
        N = {harmonics} Harmonics
      </Text>

      {/* 3D Waterfall View: Individual Harmonics */}
      {viewMode === 'waterfall' && harmonicLines.map((h, i) => (
        <group key={`h-${h.k}`}>
          <Line points={h.points} color={i % 2 === 0 ? "#ff003c" : "#ffbf00"} lineWidth={2} />
          <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[-5.5, 0, h.zOffset]} fontSize={0.25} color="#aaa">
            k={h.k}
          </Text>
        </group>
      ))}
    </group>
  );
};

export const FourierSeriesSimulation = () => {
  const [harmonics, setHarmonics] = useState(1);
  const [signalType, setSignalType] = useState('square');
  const [amplitude, setAmplitude] = useState(1);
  const [frequency, setFrequency] = useState(1);
  const [viewMode, setViewMode] = useState('waterfall'); // 'waterfall' | 'composite'
  const [isPlaying, setIsPlaying] = useState(false);
  const reqRef = useRef();

  useEffect(() => {
    if (isPlaying) {
      let lastTime = performance.now();
      const animate = (time) => {
        const delta = time - lastTime;
        if (delta > 250) {
          lastTime = time;
          setHarmonics((prev) => {
            const step = (signalType === 'square' || signalType === 'triangle') ? 2 : 1;
            let next = prev + step;
            if (next > 29) next = 1;
            return next;
          });
        }
        reqRef.current = requestAnimationFrame(animate);
      };
      reqRef.current = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(reqRef.current);
    }
  }, [isPlaying, signalType]);

  const handleSignalChange = (type) => {
    setSignalType(type);
    setHarmonics(1);
  };

  return (
    <>
      <div className="canvas-container">
        <Canvas camera={{ position: [0, 2, 9.5], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <MouseRotationGroup>
            <FourierSeriesVisualizer 
              harmonics={harmonics} 
              signalType={signalType} 
              amplitude={amplitude} 
              frequency={frequency} 
              viewMode={viewMode}
            />
          </MouseRotationGroup>
          <OrbitControls target={[0, 0, 0]} />
        </Canvas>
      </div>

      <div className="ui-overlay">
        <div className="header-panel">
          <h1 className="hero-title" style={{ fontSize: '2.2rem', margin: 0 }}>Fourier Series</h1>
          <p className="hero-subtitle" style={{ fontSize: '1rem', margin: '0.25rem 0 0.75rem 0' }}>
            Reconstruct periodic signals by summing sine and cosine harmonic components.
          </p>
        </div>

        <div className="controls-panel glass-panel ui-content">
          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Signal Shape</span>
            <select value={signalType} onChange={(e) => handleSignalChange(e.target.value)} style={{ width: '100%' }}>
              <option value="square">Square Wave (Odd Harmonics)</option>
              <option value="sawtooth">Sawtooth Wave (All Harmonics)</option>
              <option value="triangle">Triangle Wave (1/k² Decay)</option>
            </select>
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Harmonics (N: {harmonics})</span>
            <input 
              type="range" 
              min="1" max="29" 
              step={(signalType === 'square' || signalType === 'triangle') ? 2 : 1}
              value={harmonics} 
              onChange={(e) => setHarmonics(parseInt(e.target.value))} 
            />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Frequency Mult: {frequency.toFixed(1)}x</span>
            <input type="range" min="0.5" max="3" step="0.1" value={frequency} onChange={(e) => setFrequency(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Amplitude: {amplitude.toFixed(1)}</span>
            <input type="range" min="0.2" max="3" step="0.1" value={amplitude} onChange={(e) => setAmplitude(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">3D View Mode</span>
            <div className="control-row">
              <button className={`btn ${viewMode === 'waterfall' ? 'btn-active' : ''}`} onClick={() => setViewMode('waterfall')}>
                3D Waterfall
              </button>
              <button className={`btn ${viewMode === 'composite' ? 'btn-active' : ''}`} onClick={() => setViewMode('composite')}>
                Composite Wave
              </button>
            </div>
          </div>

          <div className="control-row">
            <button className="btn" onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? 'Pause Add' : 'Animate N'}
            </button>
            <button className="btn" onClick={() => setHarmonics(1)}>N=1</button>
            <button className="btn" onClick={() => setHarmonics(15)}>N=15</button>
          </div>
        </div>
      </div>
    </>
  );
};

const FourierSeries = () => <SignalsStudioPage topicId="fourier-series" Simulation={FourierSeriesSimulation} />;

export default FourierSeries;
