import React, { useState, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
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

// 3D $|H(s)|$ Surface Plot Component
const LaplaceSurface = ({ poles, zeros, showSurface }) => {
  const geometry = useMemo(() => {
    const gridRes = 50;
    const size = 8;
    const geom = new THREE.PlaneGeometry(size, size, gridRes, gridRes);
    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const c1 = new THREE.Color("#0d1b2a"); // Low magnitude
    const c2 = new THREE.Color("#00f0ff"); // Mid magnitude
    const c3 = new THREE.Color("#ff003c"); // Pole high magnitude

    for (let i = 0; i < pos.count; i++) {
      const sigma = pos.getX(i);
      const omega = pos.getY(i);

      // Compute |H(s)| = product(|s - z_j|) / product(|s - p_k|)
      let num = 1;
      zeros.forEach(([zr, zi]) => {
        num *= Math.hypot(sigma - zr, omega - zi);
      });

      let den = 1;
      poles.forEach(([pr, pi]) => {
        const dist = Math.hypot(sigma - pr, omega - pi);
        den *= Math.max(dist, 0.15); // Avoid division by zero
      });

      const mag = num / den;
      const height = Math.min(mag, 3.5);

      // Store z elevation
      pos.setZ(i, height);

      // Color mapping based on height
      const t = Math.min(height / 3.5, 1);
      const vertexColor = new THREE.Color();
      if (t < 0.5) {
        vertexColor.lerpColors(c1, c2, t * 2);
      } else {
        vertexColor.lerpColors(c2, c3, (t - 0.5) * 2);
      }

      colors[i * 3] = vertexColor.r;
      colors[i * 3 + 1] = vertexColor.g;
      colors[i * 3 + 2] = vertexColor.b;
    }

    geom.computeVertexNormals();
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geom;
  }, [poles, zeros]);

  if (!showSurface) return null;

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      <meshStandardMaterial 
        vertexColors 
        wireframe={false} 
        side={THREE.DoubleSide} 
        transparent 
        opacity={0.85} 
        roughness={0.3}
        metalness={0.2}
      />
    </mesh>
  );
};

const PoleMarker = ({ position, label }) => {
  return (
    <group position={position}>
      {/* 3D X shape for Pole */}
      <mesh rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.6, 0.1, 0.1]} />
        <meshStandardMaterial color="#ff003c" emissive="#ff003c" emissiveIntensity={0.5} />
      </mesh>
      <mesh rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.6, 0.1, 0.1]} />
        <meshStandardMaterial color="#ff003c" emissive="#ff003c" emissiveIntensity={0.5} />
      </mesh>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 0.5, 0]} fontSize={0.35} color="#ff003c">
        {label}
      </Text>
    </group>
  );
};

const ZeroMarker = ({ position, label }) => {
  return (
    <group position={position}>
      {/* 3D Ring/Sphere for Zero */}
      <mesh>
        <torusGeometry args={[0.25, 0.05, 16, 32]} />
        <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={0.5} />
      </mesh>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 0.5, 0]} fontSize={0.35} color="#00f0ff">
        {label}
      </Text>
    </group>
  );
};

const LaplaceVisualizer = ({ poles, zeros, showSurface }) => {
  return (
    <group>
      {/* Complex s-plane surface */}
      <LaplaceSurface poles={poles} zeros={zeros} showSurface={showSurface} />

      {/* Grid on s-plane */}
      <gridHelper args={[10, 20, 0x00f0ff, 0x333333]} position={[0, 0, 0]} />

      {/* j\omega axis (Imaginary - Green glow cut) */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 10, 16]} />
        <meshBasicMaterial color="#00ff88" />
      </mesh>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0.5, 0, 5.2]} fontSize={0.4} color="#00ff88">
        jω (Imag Axis / Fourier Cut)
      </Text>

      {/* \sigma axis (Real - White) */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 10, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[5, 0.35, 0.3]} anchorX="right" fontSize={0.4} color="#ffffff">
        σ (Real Axis)
      </Text>

      {/* Poles */}
      {poles.map((p, i) => (
        <PoleMarker 
          key={`p-${i}`} 
          position={[p[0], 0.2, -p[1]]} 
          label={`P${i + 1} (${p[0]}${p[1] >= 0 ? '+' : ''}${p[1]}j)`} 
        />
      ))}

      {/* Zeros */}
      {zeros.map((z, i) => (
        <ZeroMarker 
          key={`z-${i}`} 
          position={[z[0], 0.2, -z[1]]} 
          label={`Z${i + 1} (${z[0]}${z[1] >= 0 ? '+' : ''}${z[1]}j)`} 
        />
      ))}
    </group>
  );
};

export const LaplaceSimulation = () => {
  const [poles, setPoles] = useState([[-1.5, 1.5], [-1.5, -1.5]]);
  const [zeros, setZeros] = useState([[0, 0]]);
  const [showSurface, setShowSurface] = useState(true);

  // Compute stability
  const stabilityInfo = useMemo(() => {
    if (poles.length === 0) return { status: 'STABLE', class: 'badge-stable', text: 'No Poles (Always Stable)' };
    const maxReal = Math.max(...poles.map(p => p[0]));
    if (maxReal < -0.001) {
      return { status: 'STABLE', class: 'badge-stable', text: 'STABLE (All poles in LHP σ < 0)' };
    } else if (maxReal > 0.001) {
      return { status: 'UNSTABLE', class: 'badge-unstable', text: 'UNSTABLE (Poles in RHP σ > 0)' };
    } else {
      return { status: 'MARGINAL', class: 'badge-marginal', text: 'MARGINALLY STABLE (Poles on jω axis σ = 0)' };
    }
  }, [poles]);

  return (
    <>
      <div className="canvas-container">
        <Canvas camera={{ position: [0, 6, 8], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[10, 15, 10]} intensity={1.2} />
          <MouseRotationGroup>
            <LaplaceVisualizer poles={poles} zeros={zeros} showSurface={showSurface} />
          </MouseRotationGroup>
          <OrbitControls target={[0, 0, 0]} />
        </Canvas>
      </div>

      <div className="ui-overlay">
        <div className="header-panel">
          <h1 className="hero-title" style={{ fontSize: '2.2rem', margin: 0 }}>Laplace Transform</h1>
          <p className="hero-subtitle" style={{ fontSize: '1rem', margin: '0.25rem 0 0.75rem 0' }}>
            Explore continuous system stability in the complex s-plane ($s = \sigma + j\omega$).
          </p>
          <span className={`badge ${stabilityInfo.class}`}>
            ● {stabilityInfo.text}
          </span>
        </div>

        <div className="controls-panel glass-panel ui-content">
          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">System Presets</span>
            <div className="control-row">
              <button className="btn" onClick={() => { setPoles([[-1.5, 1.5], [-1.5, -1.5]]); setZeros([[0, 0]]); }}>
                Damped Osc.
              </button>
              <button className="btn" onClick={() => { setPoles([[-2, 0]]); setZeros([]); }}>
                Lowpass
              </button>
            </div>
            <div className="control-row" style={{ marginTop: '0.4rem' }}>
              <button className="btn" onClick={() => { setPoles([[1, 2], [1, -2]]); setZeros([[-1, 0]]); }}>
                Unstable
              </button>
              <button className="btn" onClick={() => { setPoles([[0, 2.5], [0, -2.5]]); setZeros([]); }}>
                Oscillator
              </button>
            </div>
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Pole 1 Real (σ): {poles[0]?.[0].toFixed(1)}</span>
            <input 
              type="range" min="-4" max="3" step="0.1" 
              value={poles[0]?.[0] ?? -1.5} 
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setPoles(prev => prev.map((p, idx) => idx === 0 ? [val, p[1]] : (idx === 1 ? [val, -p[1]] : p)));
              }} 
            />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Pole 1 Imag (jω): {Math.abs(poles[0]?.[1] ?? 0).toFixed(1)}</span>
            <input 
              type="range" min="0" max="4" step="0.1" 
              value={Math.abs(poles[0]?.[1] ?? 1.5)} 
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setPoles(prev => prev.map((p, idx) => idx === 0 ? [p[0], val] : (idx === 1 ? [p[0], -val] : p)));
              }} 
            />
          </div>

          <div className="control-group" style={{ width: '100%', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input 
              type="checkbox" 
              id="surface-toggle" 
              checked={showSurface} 
              onChange={(e) => setShowSurface(e.target.checked)} 
            />
            <label htmlFor="surface-toggle" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>Show |H(s)| Surface Plot</label>
          </div>
        </div>
      </div>
    </>
  );
};

const Laplace = () => <SignalsStudioPage topicId="laplace" Simulation={LaplaceSimulation} />;

export default Laplace;
