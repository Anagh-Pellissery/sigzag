import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Sphere, Text } from '@react-three/drei';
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

const FourierVisualizer = ({ windingFreq, signalType, amplitude, frequency }) => {
  const evaluateSignal = useCallback((t) => {
    if (signalType === 'dual_sine') {
      return amplitude * (Math.cos(2 * Math.PI * 2 * frequency * t) + 0.6 * Math.cos(2 * Math.PI * 5 * frequency * t));
    }
    if (signalType === 'square') {
      return amplitude * (Math.sin(2 * Math.PI * 2 * frequency * t) >= 0 ? 1 : -1);
    }
    if (signalType === 'sawtooth') {
      const cycle = (2 * frequency * t) % 2;
      return amplitude * (cycle - 1);
    }
    if (signalType === 'gaussian') {
      return amplitude * Math.exp(-Math.pow((t - 1.5) * 3, 2));
    }
    return 0;
  }, [signalType, amplitude, frequency]);

  // Compute 3D winding spiral points and center of mass for active windingFreq
  const { points, centerOfMass } = useMemo(() => {
    const pts = [];
    let cmX = 0;
    let cmY = 0;
    const tMax = 3;
    const dt = 0.005;
    let count = 0;

    for (let t = 0; t <= tMax; t += dt) {
      const val = evaluateSignal(t);
      const theta = -2 * Math.PI * windingFreq * t;
      const x = val * Math.cos(theta);
      const y = val * Math.sin(theta);
      const z = -t; // Time extends backwards
      
      pts.push(new THREE.Vector3(x, y, z));
      cmX += x;
      cmY += y;
      count++;
    }

    return { 
      points: pts, 
      centerOfMass: new THREE.Vector3(cmX / count, cmY / count, 0)
    };
  }, [windingFreq, evaluateSignal]);

  // Compute full frequency spectrum curve |X(f)| across f = 0 to 6 Hz
  const spectrumPoints = useMemo(() => {
    const pts = [];
    const tMax = 3;
    const dt = 0.01;
    for (let f = 0; f <= 6; f += 0.05) {
      let cmX = 0;
      let cmY = 0;
      let count = 0;
      for (let t = 0; t <= tMax; t += dt) {
        const val = evaluateSignal(t);
        const theta = -2 * Math.PI * f * t;
        cmX += val * Math.cos(theta);
        cmY += val * Math.sin(theta);
        count++;
      }
      const mag = Math.hypot(cmX / count, cmY / count);
      // Map frequency f to X axis: f - 3, mag to Y axis: -2.5 + mag * 2
      pts.push(new THREE.Vector3(f - 3, -2.2 + mag * 2.5, 0.5));
    }
    return pts;
  }, [evaluateSignal]);

  // Active frequency marker on spectrum graph
  const activeSpectrumPos = useMemo(() => {
    const cmX = centerOfMass.x;
    const cmY = centerOfMass.y;
    const mag = Math.hypot(cmX, cmY);
    return new THREE.Vector3(windingFreq - 3, -2.2 + mag * 2.5, 0.5);
  }, [windingFreq, centerOfMass]);

  return (
    <group>
      {/* Center of mass pointer */}
      <Line points={[new THREE.Vector3(0, 0, 0), centerOfMass]} color="#00f0ff" lineWidth={3} />
      <Sphere position={centerOfMass} args={[0.07, 16, 16]}>
        <meshBasicMaterial color="#00f0ff" />
      </Sphere>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[centerOfMass.x, centerOfMass.y + 0.25, 0]} fontSize={0.22} color="#00f0ff">
        Center of Mass ({centerOfMass.length().toFixed(2)})
      </Text>

      {/* The 3D wrapped spiral signal */}
      <Line points={points} color="#ff003c" lineWidth={3} />

      {/* Axes */}
      <Line points={[new THREE.Vector3(-2, 0, 0), new THREE.Vector3(2, 0, 0)]} color="#555555" />
      <Line points={[new THREE.Vector3(0, -2, 0), new THREE.Vector3(0, 2, 0)]} color="#555555" />
      <Line points={[new THREE.Vector3(0, 0, -3), new THREE.Vector3(0, 0, 0)]} color="#555555" />
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[2.2, 0, 0]} fontSize={0.2} color="#aaa">Re</Text>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 2.2, 0]} fontSize={0.2} color="#aaa">Im</Text>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 0, -3.2]} fontSize={0.2} color="#aaa">Time (t)</Text>

      {/* Frequency Spectrum Graph |X(f)| at the bottom */}
      <group position={[0, -0.5, 0]}>
        <Line points={spectrumPoints} color="#00ff88" lineWidth={3} />
        <Line points={[new THREE.Vector3(-3, -2.2, 0.5), new THREE.Vector3(3, -2.2, 0.5)]} color="#888888" />
        <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[3.4, -2.2, 0.5]} fontSize={0.2} color="#00ff88">f (Hz)</Text>
        <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[-3, -1.8, 0.5]} fontSize={0.2} color="#00ff88">Spectrum |X(f)|</Text>

        {/* Current Winding Frequency Marker on Spectrum */}
        <Sphere position={activeSpectrumPos} args={[0.08, 16, 16]}>
          <meshBasicMaterial color="#ffff00" />
        </Sphere>
        <Line points={[new THREE.Vector3(windingFreq - 3, -2.2, 0.5), activeSpectrumPos]} color="#ffff00" lineWidth={2} />
      </group>
    </group>
  );
};

export const FourierSimulation = () => {
  const [windingFreq, setWindingFreq] = useState(2.0);
  const [signalType, setSignalType] = useState('dual_sine');
  const [amplitude, setAmplitude] = useState(1);
  const [frequency, setFrequency] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const reqRef = useRef();

  useEffect(() => {
    if (isPlaying) {
      let lastTime = performance.now();
      const animate = (time) => {
        const delta = time - lastTime;
        lastTime = time;
        setWindingFreq((prev) => {
          let next = prev + 0.001 * delta * 0.4;
          if (next >= 6) next = 0;
          return next;
        });
        reqRef.current = requestAnimationFrame(animate);
      };
      reqRef.current = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(reqRef.current);
    }
  }, [isPlaying]);

  return (
    <>
      <div className="canvas-container">
        <Canvas camera={{ position: [3, 2, 4], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <MouseRotationGroup>
            <FourierVisualizer windingFreq={windingFreq} signalType={signalType} amplitude={amplitude} frequency={frequency} />
          </MouseRotationGroup>
          <OrbitControls maxDistance={12} minDistance={1} target={[0, -0.5, -1.5]} />
        </Canvas>
      </div>

      <div className="ui-overlay">
        <div className="header-panel">
          <h1 className="hero-title" style={{ fontSize: '2.2rem', margin: 0 }}>Fourier Transform</h1>
          <p className="hero-subtitle" style={{ fontSize: '1rem', margin: '0.25rem 0 0.75rem 0' }}>
            Wrap signals into 3D spirals. Peak center of mass reveals hidden frequency components.
          </p>
        </div>

        <div className="controls-panel glass-panel ui-content">
          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Signal Waveform</span>
            <select value={signalType} onChange={(e) => setSignalType(e.target.value)} style={{ width: '100%' }}>
              <option value="dual_sine">Dual Sine (2Hz + 5Hz)</option>
              <option value="square">Square Wave (Harmonics)</option>
              <option value="sawtooth">Sawtooth Wave</option>
              <option value="gaussian">Gaussian Pulse</option>
            </select>
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Amplitude: {amplitude.toFixed(1)}</span>
            <input type="range" min="0.2" max="3" step="0.1" value={amplitude} onChange={(e) => setAmplitude(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Frequency Mult: {frequency.toFixed(1)}x</span>
            <input type="range" min="0.5" max="3" step="0.1" value={frequency} onChange={(e) => setFrequency(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Winding Freq: {windingFreq.toFixed(2)} Hz</span>
            <input 
              type="range" 
              min="0" max="6" step="0.02" 
              value={windingFreq} 
              onChange={(e) => setWindingFreq(parseFloat(e.target.value))} 
            />
          </div>

          <div className="control-row">
            <button className="btn" onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? 'Pause Sweep' : 'Auto Sweep'}
            </button>
            <button className="btn" onClick={() => setWindingFreq(2.0)}>
              Snap 2Hz
            </button>
            <button className="btn" onClick={() => setWindingFreq(5.0)}>
              Snap 5Hz
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

const Fourier = () => <SignalsStudioPage topicId="fourier" Simulation={FourierSimulation} />;

export default Fourier;
