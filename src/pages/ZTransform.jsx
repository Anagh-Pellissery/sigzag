import React, { useState, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Ring } from '@react-three/drei';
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

// 3D $|X(z)|$ Surface Plot Component over Complex Z-Plane
const ZSurface = ({ poles, zeros, showSurface }) => {
  const geometry = useMemo(() => {
    const gridRes = 50;
    const size = 6;
    const geom = new THREE.PlaneGeometry(size, size, gridRes, gridRes);
    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const c1 = new THREE.Color("#09101d"); // Base color
    const c2 = new THREE.Color("#00ff88"); // Unit circle / Mid color
    const c3 = new THREE.Color("#ff003c"); // High peak pole color

    for (let i = 0; i < pos.count; i++) {
      const zx = pos.getX(i);
      const zy = pos.getY(i);

      let num = 1;
      zeros.forEach(([zr, zi]) => {
        num *= Math.hypot(zx - zr, zy - zi);
      });

      let den = 1;
      poles.forEach(([pr, pi]) => {
        const dist = Math.hypot(zx - pr, zy - pi);
        den *= Math.max(dist, 0.15); // Prevent division by 0
      });

      const mag = num / den;
      const height = Math.min(mag, 3.5);

      pos.setZ(i, height);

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

const ZPoleMarker = ({ position, label }) => (
  <group position={position}>
    <mesh rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[0.4, 0.08, 0.08]} />
      <meshStandardMaterial color="#ff003c" emissive="#ff003c" emissiveIntensity={0.5} />
    </mesh>
    <mesh rotation={[0, 0, -Math.PI / 4]}>
      <boxGeometry args={[0.4, 0.08, 0.08]} />
      <meshStandardMaterial color="#ff003c" emissive="#ff003c" emissiveIntensity={0.5} />
    </mesh>
    <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 0.4, 0]} fontSize={0.3} color="#ff003c">
      {label}
    </Text>
  </group>
);

const ZZeroMarker = ({ position, label }) => (
  <group position={position}>
    <mesh>
      <torusGeometry args={[0.2, 0.04, 16, 32]} />
      <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={0.5} />
    </mesh>
    <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 0.4, 0]} fontSize={0.3} color="#00f0ff">
      {label}
    </Text>
  </group>
);

const ZTransformVisualizer = ({ poles, zeros, showSurface }) => {
  return (
    <group>
      {/* 3D Surface */}
      <ZSurface poles={poles} zeros={zeros} showSurface={showSurface} />

      {/* Grid */}
      <gridHelper args={[8, 16, 0x00f0ff, 0x333333]} position={[0, 0, 0]} />

      {/* Glowing Unit Circle |z| = 1 */}
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <Ring args={[0.98, 1.02, 64]} position={[0, 0, 0.02]}>
          <meshBasicMaterial color="#00ff88" side={THREE.DoubleSide} />
        </Ring>
      </group>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[1.2, 0.2, 1.2]} fontSize={0.35} color="#00ff88">
        Unit Circle (|z| = 1 - DTFT)
      </Text>

      {/* Real & Imaginary Axes */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 8, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 8, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[4.2, 0, 0]} fontSize={0.35} color="#ffffff">Re(z)</Text>
      <Text font={sceneFont} renderOrder={10} material-depthTest={false} position={[0, 0, -4.2]} fontSize={0.35} color="#ffffff">Im(z)</Text>

      {/* Poles */}
      {poles.map((p, i) => (
        <ZPoleMarker 
          key={`zp-${i}`} 
          position={[p[0], 0.2, -p[1]]} 
          label={`P${i + 1} (${p[0]}${p[1] >= 0 ? '+' : ''}${p[1]}j)`} 
        />
      ))}

      {/* Zeros */}
      {zeros.map((z, i) => (
        <ZZeroMarker 
          key={`zz-${i}`} 
          position={[z[0], 0.2, -z[1]]} 
          label={`Z${i + 1} (${z[0]}${z[1] >= 0 ? '+' : ''}${z[1]}j)`} 
        />
      ))}
    </group>
  );
};

export const ZTransformSimulation = () => {
  const [poles, setPoles] = useState([[0.6, 0.6], [0.6, -0.6]]);
  const [zeros, setZeros] = useState([[0, 0]]);
  const [showSurface, setShowSurface] = useState(true);

  // Compute stability
  const stabilityInfo = useMemo(() => {
    if (poles.length === 0) return { status: 'STABLE', class: 'badge-stable', text: 'No Poles (FIR Filter - Stable)' };
    const maxMag = Math.max(...poles.map(p => Math.hypot(p[0], p[1])));
    if (maxMag < 0.999) {
      return { status: 'STABLE', class: 'badge-stable', text: `STABLE (All poles inside unit circle |z| = ${maxMag.toFixed(2)} < 1)` };
    } else if (maxMag > 1.001) {
      return { status: 'UNSTABLE', class: 'badge-unstable', text: `UNSTABLE (Pole outside unit circle |z| = ${maxMag.toFixed(2)} > 1)` };
    } else {
      return { status: 'MARGINAL', class: 'badge-marginal', text: `MARGINALLY STABLE (Pole on unit circle |z| = 1.0)` };
    }
  }, [poles]);

  return (
    <>
      <div className="canvas-container">
        <Canvas camera={{ position: [0, 6, 7], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[10, 15, 10]} intensity={1.2} />
          <MouseRotationGroup>
            <ZTransformVisualizer poles={poles} zeros={zeros} showSurface={showSurface} />
          </MouseRotationGroup>
          <OrbitControls target={[0, 0, 0]} />
        </Canvas>
      </div>

      <div className="ui-overlay">
        <div className="header-panel">
          <h1 className="hero-title" style={{ fontSize: '2.2rem', margin: 0 }}>Z-Transform</h1>
          <p className="hero-subtitle" style={{ fontSize: '1rem', margin: '0.25rem 0 0.75rem 0' }}>
            Discrete-time system stability on the complex z-plane (z = r e^jΩ).
          </p>
          <span className={`badge ${stabilityInfo.class}`}>
            ● {stabilityInfo.text}
          </span>
        </div>

        <div className="controls-panel glass-panel ui-content">
          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">System Presets</span>
            <div className="control-row">
              <button className="btn" onClick={() => { setPoles([[0.6, 0.6], [0.6, -0.6]]); setZeros([[0, 0]]); }}>
                Stable Resonator
              </button>
              <button className="btn" onClick={() => { setPoles([[0.5, 0]]); setZeros([]); }}>
                First Order IIR
              </button>
            </div>
            <div className="control-row" style={{ marginTop: '0.4rem' }}>
              <button className="btn" onClick={() => { setPoles([[1.2, 0.3], [1.2, -0.3]]); setZeros([[0, 0]]); }}>
                Unstable System
              </button>
              <button className="btn" onClick={() => { setPoles([[0, 1], [0, -1]]); setZeros([]); }}>
                Oscillator
              </button>
            </div>
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Pole Radius r: {Math.hypot(poles[0]?.[0] ?? 0, poles[0]?.[1] ?? 0).toFixed(2)}</span>
            <input 
              type="range" min="0.1" max="1.8" step="0.05" 
              value={Math.hypot(poles[0]?.[0] ?? 0.6, poles[0]?.[1] ?? 0.6)} 
              onChange={(e) => {
                const newR = parseFloat(e.target.value);
                const oldR = Math.hypot(poles[0][0], poles[0][1]) || 1;
                const scale = newR / oldR;
                setPoles(prev => prev.map(p => [p[0] * scale, p[1] * scale]));
              }} 
            />
          </div>

          <div className="control-group" style={{ width: '100%' }}>
            <span className="control-label">Pole Angle (rad): {Math.atan2(Math.abs(poles[0]?.[1] ?? 0), poles[0]?.[0] ?? 1).toFixed(2)}</span>
            <input 
              type="range" min="0" max="3.14" step="0.05" 
              value={Math.atan2(Math.abs(poles[0]?.[1] ?? 0.6), poles[0]?.[0] ?? 0.6)} 
              onChange={(e) => {
                const theta = parseFloat(e.target.value);
                const r = Math.hypot(poles[0][0], poles[0][1]);
                setPoles([[r * Math.cos(theta), r * Math.sin(theta)], [r * Math.cos(theta), -r * Math.sin(theta)]]);
              }} 
            />
          </div>

          <div className="control-group" style={{ width: '100%', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input 
              type="checkbox" 
              id="z-surface-toggle" 
              checked={showSurface} 
              onChange={(e) => setShowSurface(e.target.checked)} 
            />
            <label htmlFor="z-surface-toggle" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>Show |X(z)| Surface Plot</label>
          </div>
        </div>
      </div>
    </>
  );
};

const ZTransform = () => <SignalsStudioPage topicId="ztransform" Simulation={ZTransformSimulation} />;

export default ZTransform;
