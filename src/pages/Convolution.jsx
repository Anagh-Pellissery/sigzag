import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import * as THREE from 'three';

const ConvolutionVisualizer = ({ offset, signalF, ampF, lenF, signalG, ampG, lenG }) => {
  // Define our functions based on props
  const getVal = (type, x, amp, len) => {
    const halfLen = len / 2;
    if (type === 'square') return (x >= -halfLen && x <= halfLen) ? amp : 0;
    if (type === 'triangle') return (x >= -halfLen && x <= halfLen) ? amp * (1 - Math.abs(x) / halfLen) : 0;
    if (type === 'sine') return (x >= -halfLen && x <= halfLen) ? amp * Math.sin(x * (2 * Math.PI / len)) : 0;
    if (type === 'exp') return (x >= 0 && x <= len) ? amp * Math.exp(-x * (2 / len)) : 0;
    return 0;
  };

  const f = (x) => getVal(signalF, x, ampF, lenF);
  const g = (x) => getVal(signalG, x, ampG, lenG);

  // Generate points for Signals
  const pointsF = useMemo(() => {
    const pts = [];
    for (let x = -5; x <= 5; x += 0.05) {
      pts.push(new THREE.Vector3(x, f(x), 0));
    }
    return pts;
  }, [signalF, ampF, lenF]);

  const pointsG = useMemo(() => {
    const pts = [];
    for (let x = -5; x <= 5; x += 0.05) {
      // g(t - tau) -> shifting g by 'offset'
      pts.push(new THREE.Vector3(x, g(offset - x), 0.5)); // Slightly forward to avoid z-fighting
    }
    return pts;
  }, [offset, signalG, ampG, lenG]);

  // Generate points for Convolution Result
  const pointsConv = useMemo(() => {
    const pts = [];
    for (let t = -5; t <= offset; t += 0.1) {
      let integral = 0;
      const dTau = 0.05;
      for (let tau = -5; tau <= 5; tau += dTau) {
        integral += f(tau) * g(t - tau) * dTau;
      }
      pts.push(new THREE.Vector3(t, integral, 0));
    }
    if (pts.length === 0) pts.push(new THREE.Vector3(-5, 0, 0));
    return pts;
  }, [offset, signalF, ampF, lenF, signalG, ampG, lenG]);

  return (
    <group>
      {/* Background Grid */}
      <gridHelper args={[20, 20, 0xffffff, 0x444444]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} />
      
      {/* Signal F (Static) */}
      <Line points={pointsF} color="#00f0ff" lineWidth={3} />
      <Text position={[4, 1.5, 0]} color="#00f0ff" fontSize={0.5}>f(t)</Text>

      {/* Signal G (Moving) */}
      <Line points={pointsG} color="#ff003c" lineWidth={3} />
      <Text position={[offset + 2, 1.5, 0.5]} color="#ff003c" fontSize={0.5}>g(t-τ)</Text>

      {/* Resulting Convolution (Lower track) */}
      <group position={[0, -3, 0]}>
        <Line points={pointsConv} color="#00ff00" lineWidth={4} />
        <Text position={[4, 1.5, 0]} color="#00ff00" fontSize={0.5}>(f * g)(t)</Text>
        <gridHelper args={[20, 20, 0xffffff, 0x222222]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} />
      </group>
    </group>
  );
};

const Convolution = () => {
  const [offset, setOffset] = useState(-5);
  const [signalF, setSignalF] = useState('square');
  const [ampF, setAmpF] = useState(1);
  const [lenF, setLenF] = useState(2);
  const [signalG, setSignalG] = useState('triangle');
  const [ampG, setAmpG] = useState(1);
  const [lenG, setLenG] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);
  const reqRef = useRef();

  useEffect(() => {
    if (isPlaying) {
      let lastTime = performance.now();
      const animate = (time) => {
        const delta = time - lastTime;
        lastTime = time;
        setOffset((prev) => {
          let next = prev + 0.001 * delta * 2;
          if (next >= 5) next = -5;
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
        <Canvas camera={{ position: [0, 0, 10], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <ConvolutionVisualizer 
            offset={offset} 
            signalF={signalF} ampF={ampF} lenF={lenF} 
            signalG={signalG} ampG={ampG} lenG={lenG} 
          />
          <OrbitControls />
        </Canvas>
      </div>

      <div className="ui-overlay ui-content">
        <div style={{ padding: '2rem' }}>
          <h1 className="hero-title" style={{ fontSize: '2.5rem', textAlign: 'left', marginBottom: '0.5rem' }}>Convolution</h1>
          <p className="hero-subtitle" style={{ textAlign: 'left', margin: 0 }}>Discover how systems react to signals by sliding one function over another.</p>
        </div>
        
        <div className="controls-panel glass-panel" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
          <div className="control-group">
            <span className="control-label">Signal f(t)</span>
            <select style={{background: 'transparent', color: '#fff', border: '1px solid #444', padding: '5px'}} value={signalF} onChange={(e) => setSignalF(e.target.value)}>
              <option value="square">Square</option>
              <option value="triangle">Triangle</option>
              <option value="sine">Sine</option>
              <option value="exp">Exponential</option>
            </select>
          </div>
          <div className="control-group">
            <span className="control-label">f(t) Amplitude: {ampF.toFixed(1)}</span>
            <input type="range" min="0.1" max="5" step="0.1" value={ampF} onChange={(e) => setAmpF(parseFloat(e.target.value))} />
          </div>
          <div className="control-group">
            <span className="control-label">f(t) Length: {lenF.toFixed(1)}</span>
            <input type="range" min="0.5" max="10" step="0.5" value={lenF} onChange={(e) => setLenF(parseFloat(e.target.value))} />
          </div>

          <div className="control-group">
            <span className="control-label">Signal g(t)</span>
            <select style={{background: 'transparent', color: '#fff', border: '1px solid #444', padding: '5px'}} value={signalG} onChange={(e) => setSignalG(e.target.value)}>
              <option value="square">Square</option>
              <option value="triangle">Triangle</option>
              <option value="sine">Sine</option>
              <option value="exp">Exponential</option>
            </select>
          </div>
          <div className="control-group">
            <span className="control-label">g(t) Amplitude: {ampG.toFixed(1)}</span>
            <input type="range" min="0.1" max="5" step="0.1" value={ampG} onChange={(e) => setAmpG(parseFloat(e.target.value))} />
          </div>
          <div className="control-group">
            <span className="control-label">g(t) Length: {lenG.toFixed(1)}</span>
            <input type="range" min="0.5" max="10" step="0.5" value={lenG} onChange={(e) => setLenG(parseFloat(e.target.value))} />
          </div>

          <div className="control-group">
            <span className="control-label">Time Shift (t: {offset.toFixed(2)})</span>
            <input 
              type="range" 
              min="-5" max="5" step="0.05" 
              value={offset} 
              onChange={(e) => setOffset(parseFloat(e.target.value))} 
            />
          </div>
          <button className="btn" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button className="btn" onClick={() => setOffset(0)}>Reset Center</button>
        </div>
      </div>
    </>
  );
};

export default Convolution;
