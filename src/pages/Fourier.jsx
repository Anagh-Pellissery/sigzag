import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Sphere, Text } from '@react-three/drei';
import * as THREE from 'three';
const MouseRotationGroup = ({ children }) => {
  const groupRef = useRef();
  useFrame((state) => {
    const targetX = state.pointer.y * Math.PI * 0.25;
    const targetY = state.pointer.x * Math.PI * 0.5;
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.1;
    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.1;
  });
  return <group ref={groupRef}>{children}</group>;
};

const FourierVisualizer = ({ windingFreq, signalType, amplitude, frequency }) => {
  const f = (t) => {
    if (signalType === 'dual_sine') return amplitude * (Math.cos(2 * Math.PI * 2 * frequency * t) + 0.5 * Math.cos(2 * Math.PI * 5 * frequency * t));
    if (signalType === 'square') return amplitude * (Math.sin(2 * Math.PI * 2 * frequency * t) > 0 ? 1 : -1);
    if (signalType === 'sawtooth') return amplitude * ((2 * frequency * t) % 2 - 1);
    return 0;
  };

  // Time domain wrapping
  // We map the 1D signal to a 3D spiral based on the winding frequency
  const { points, centerOfMass } = useMemo(() => {
    const pts = [];
    let cmX = 0;
    let cmY = 0;
    const tMax = 3;
    const dt = 0.005;
    let count = 0;

    for (let t = 0; t <= tMax; t += dt) {
      const val = f(t);
      // Euler's formula: e^(-i * 2 * pi * f_w * t) -> cos(-theta) + i sin(-theta)
      const theta = -2 * Math.PI * windingFreq * t;
      const x = val * Math.cos(theta);
      const y = val * Math.sin(theta);
      const z = -t; // let time extend backwards into the screen
      
      pts.push(new THREE.Vector3(x, y, z));
      cmX += x;
      cmY += y;
      count++;
    }

    return { 
      points: pts, 
      centerOfMass: new THREE.Vector3(cmX / count, cmY / count, 0)
    };
  }, [windingFreq, signalType, amplitude, frequency]);

  return (
    <group>
      {/* Center of mass pointer */}
      <Line points={[new THREE.Vector3(0,0,0), centerOfMass]} color="#00f0ff" lineWidth={2} />
      <Sphere position={centerOfMass} args={[0.05, 16, 16]}>
        <meshBasicMaterial color="#00f0ff" />
      </Sphere>
      <Text position={[centerOfMass.x, centerOfMass.y + 0.2, 0]} fontSize={0.2} color="#00f0ff">
        Center of Mass
      </Text>

      {/* The wrapped signal */}
      <Line points={points} color="#ff003c" lineWidth={2} />

      {/* Axes */}
      <Line points={[new THREE.Vector3(-2, 0, 0), new THREE.Vector3(2, 0, 0)]} color="#444" />
      <Line points={[new THREE.Vector3(0, -2, 0), new THREE.Vector3(0, 2, 0)]} color="#444" />
      <Line points={[new THREE.Vector3(0, 0, -3), new THREE.Vector3(0, 0, 0)]} color="#444" />
      <Text position={[2.2, 0, 0]} fontSize={0.2} color="#aaa">Re</Text>
      <Text position={[0, 2.2, 0]} fontSize={0.2} color="#aaa">Im</Text>
      <Text position={[0, 0, -3.2]} fontSize={0.2} color="#aaa">Time</Text>
    </group>
  );
};

const Fourier = () => {
  const [windingFreq, setWindingFreq] = useState(0.5);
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
          let next = prev + 0.001 * delta * 0.5;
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
        <Canvas camera={{ position: [3, 2, 3], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <MouseRotationGroup>
            <FourierVisualizer windingFreq={windingFreq} signalType={signalType} amplitude={amplitude} frequency={frequency} />
          </MouseRotationGroup>
          <OrbitControls 
            maxDistance={10} 
            minDistance={1}
            target={[0, 0, -1.5]}
          />
        </Canvas>
      </div>

      <div className="ui-overlay ui-content">
        <div style={{ padding: '2rem', pointerEvents: 'none' }}>
          <h1 className="hero-title" style={{ fontSize: '2.5rem', textAlign: 'left', marginBottom: '0.5rem' }}>Fourier Transform</h1>
          <p className="hero-subtitle" style={{ textAlign: 'left', margin: 0 }}>Wrap a signal around a circle to discover its hidden frequencies.</p>
        </div>
        
        <div className="controls-panel glass-panel ui-content" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
          <div className="control-group">
            <span className="control-label">Signal</span>
            <select style={{background: 'transparent', color: '#fff', border: '1px solid #444', padding: '5px'}} value={signalType} onChange={(e) => setSignalType(e.target.value)}>
              <option value="dual_sine">Dual Sine (2Hz + 5Hz)</option>
              <option value="square">Square Wave</option>
              <option value="sawtooth">Sawtooth</option>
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
            <span className="control-label">Winding Frequency ({windingFreq.toFixed(2)} Hz)</span>
            <input 
              type="range" 
              min="0" max="6" step="0.05" 
              value={windingFreq} 
              onChange={(e) => setWindingFreq(parseFloat(e.target.value))} 
            />
          </div>
          <button className="btn" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button className="btn" onClick={() => setWindingFreq(2)}>Find 2Hz</button>
          <button className="btn" onClick={() => setWindingFreq(5)}>Find 5Hz</button>
        </div>
      </div>
    </>
  );
};

export default Fourier;
