import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import { sceneFont } from '../features/studio/sceneFont.js';
import * as THREE from 'three';
import SignalsStudioPage from '../features/studio/SignalsStudioPage.jsx';

const ConvolutionVisualizer = ({ offset, signalF, ampF, lenF, signalG, ampG, lenG }) => {
  // Evaluates signal values
  const getVal = useCallback((type, x, amp, len) => {
    const halfLen = len / 2;
    if (type === 'square') return (x >= -halfLen && x <= halfLen) ? amp : 0;
    if (type === 'triangle') return (x >= -halfLen && x <= halfLen) ? amp * (1 - Math.abs(x) / halfLen) : 0;
    if (type === 'sine') return (x >= -halfLen && x <= halfLen) ? amp * Math.max(0, Math.sin(x * (Math.PI / halfLen))) : 0;
    if (type === 'exp') return (x >= 0 && x <= len) ? amp * Math.exp(-x * (2 / len)) : 0;
    if (type === 'gaussian') return amp * Math.exp(-Math.pow(x / (halfLen * 0.6), 2));
    return 0;
  }, []);

  const f = useCallback((x) => getVal(signalF, x, ampF, lenF), [signalF, ampF, lenF, getVal]);
  const g = useCallback((x) => getVal(signalG, x, ampG, lenG), [signalG, ampG, lenG, getVal]);

  // Points for Signal F (Static input signal)
  const pointsF = useMemo(() => {
    const pts = [];
    for (let x = -5; x <= 5; x += 0.05) {
      pts.push(new THREE.Vector3(x, f(x), 0));
    }
    return pts;
  }, [f]);

  // Points for Signal G (Shifted and flipped kernel g(t - tau))
  const pointsG = useMemo(() => {
    const pts = [];
    for (let x = -5; x <= 5; x += 0.05) {
      pts.push(new THREE.Vector3(x, g(offset - x), 0.1));
    }
    return pts;
  }, [offset, g]);

  // Points and filled geometry for Overlapping Product f(tau) * g(t - tau)
  const { productPoints, productShapeGeom } = useMemo(() => {
    const pts = [];
    const shape = new THREE.Shape();
    shape.moveTo(-5, 0);

    for (let tau = -5; tau <= 5; tau += 0.05) {
      const prod = f(tau) * g(offset - tau);
      pts.push(new THREE.Vector3(tau, prod, 0.2));
      shape.lineTo(tau, prod);
    }
    shape.lineTo(5, 0);
    shape.lineTo(-5, 0);

    const geom = new THREE.ShapeGeometry(shape);
    return { productPoints: pts, productShapeGeom: geom };
  }, [offset, f, g]);
  // A new overlap shape is built on every frame while playing; free the previous one on the GPU.
  useEffect(() => () => productShapeGeom.dispose(), [productShapeGeom]);

  // Points for Convolution Result (f * g)(t) traced over time t
  const pointsConv = useMemo(() => {
    const pts = [];
    const dTau = 0.05;
    for (let t = -5; t <= offset; t += 0.05) {
      let integral = 0;
      for (let tau = -5; tau <= 5; tau += dTau) {
        integral += f(tau) * g(t - tau) * dTau;
      }
      pts.push(new THREE.Vector3(t, integral, 0));
    }
    if (pts.length === 0) pts.push(new THREE.Vector3(-5, 0, 0));
    return pts;
  }, [offset, f, g]);

  // Current convolution integral magnitude at time offset
  const currentConvVal = useMemo(() => {
    let integral = 0;
    const dTau = 0.05;
    for (let tau = -5; tau <= 5; tau += dTau) {
      integral += f(tau) * g(offset - tau) * dTau;
    }
    return integral;
  }, [offset, f, g]);

  return (
    <group>
      {/* Top Track Grid */}
      <gridHelper args={[20, 20, 0x00f0ff, 0x333333]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} />
      
      {/* Signal F (Static - Cyan) */}
      <Line points={pointsF} color="#00f0ff" lineWidth={3} />
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[-5, 1.6, 0]} color="#00f0ff" fontSize={0.35}>f(τ)</Text>

      {/* Signal G (Moving/Shifted - Red) */}
      <Line points={pointsG} color="#ff003c" lineWidth={3} />
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[Math.min(4.5, offset + 1.2), 1.6, 0.1]} color="#ff003c" fontSize={0.35}>g(t - τ)</Text>

      {/* Shaded Overlap Area f(tau) * g(t - tau) in Yellow */}
      <mesh geometry={productShapeGeom} position={[0, 0, 0.15]}>
        <meshBasicMaterial color="#ffea00" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <Line points={productPoints} color="#ffea00" lineWidth={2} />

      {/* Lower Track: Resulting Convolution (f * g)(t) */}
      <group position={[0, -3.2, 0]}>
        <gridHelper args={[20, 20, 0x00ff88, 0x222222]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} />
        <Line points={pointsConv} color="#00ff88" lineWidth={4} />
        <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[-5, 1.6, 0]} color="#00ff88" fontSize={0.35}>(f * g)(t)</Text>

        {/* Current Time Shift t Marker */}
        <Line 
          points={[new THREE.Vector3(offset, 0, 0.1), new THREE.Vector3(offset, currentConvVal, 0.1)]} 
          color="#ffea00" 
          lineWidth={3} 
        />
        <mesh position={[offset, currentConvVal, 0.1]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#ffea00" />
        </mesh>
        <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[offset, currentConvVal + 0.35, 0.1]} color="#ffea00" fontSize={0.3}>
          t = {offset.toFixed(2)}
        </Text>
      </group>
    </group>
  );
};

export const ConvolutionSimulation = () => {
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
          let next = prev + 0.001 * delta * 1.5;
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
        <Canvas camera={{ position: [0, 0, 9], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <ConvolutionVisualizer 
            offset={offset} 
            signalF={signalF} ampF={ampF} lenF={lenF} 
            signalG={signalG} ampG={ampG} lenG={lenG} 
          />
          <OrbitControls target={[0, -1, 0]} />
        </Canvas>
      </div>

      <div className="ui-overlay">
        <div className="header-panel">
          <h1 className="hero-title" style={{ fontSize: '2.2rem', margin: 0 }}>Convolution</h1>
          <p className="hero-subtitle" style={{ fontSize: '1rem', margin: '0.25rem 0 0.75rem 0' }}>
            Slide kernel $g(t - \tau)$ over signal $f(\tau)$. Yellow region shows product overlap integrated over time.
          </p>
        </div>

        <div className="controls-panel glass-panel ui-content">
          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Signal f(t)</span>
            <select value={signalF} onChange={(e) => setSignalF(e.target.value)} style={{ width: '100%' }}>
              <option value="square">Square Wave</option>
              <option value="triangle">Triangle Wave</option>
              <option value="sine">Half-Sine Wave</option>
              <option value="exp">Exponential Decay</option>
              <option value="gaussian">Gaussian Pulse</option>
            </select>
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">f(t) Amplitude: {ampF.toFixed(1)}</span>
            <input type="range" min="0.2" max="3" step="0.1" value={ampF} onChange={(e) => setAmpF(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">f(t) Length: {lenF.toFixed(1)}</span>
            <input type="range" min="0.5" max="5" step="0.5" value={lenF} onChange={(e) => setLenF(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Kernel g(t)</span>
            <select value={signalG} onChange={(e) => setSignalG(e.target.value)} style={{ width: '100%' }}>
              <option value="square">Square Wave</option>
              <option value="triangle">Triangle Wave</option>
              <option value="sine">Half-Sine Wave</option>
              <option value="exp">Exponential Decay</option>
              <option value="gaussian">Gaussian Pulse</option>
            </select>
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">g(t) Amplitude: {ampG.toFixed(1)}</span>
            <input type="range" min="0.2" max="3" step="0.1" value={ampG} onChange={(e) => setAmpG(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">g(t) Length: {lenG.toFixed(1)}</span>
            <input type="range" min="0.5" max="5" step="0.5" value={lenG} onChange={(e) => setLenG(parseFloat(e.target.value))} />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Time Shift (t = {offset.toFixed(2)})</span>
            <input 
              type="range" 
              min="-5" max="5" step="0.02" 
              value={offset} 
              onChange={(e) => setOffset(parseFloat(e.target.value))} 
            />
          </div>

          <div className="control-row">
            <button className="btn" onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? 'Pause' : 'Play Slide'}
            </button>
            <button className="btn" onClick={() => setOffset(0)}>
              Center t=0
            </button>
            <button className="btn" onClick={() => setOffset(-5)}>
              Reset t=-5
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

const Convolution = () => <SignalsStudioPage topicId="convolution" Simulation={ConvolutionSimulation} />;

export default Convolution;
