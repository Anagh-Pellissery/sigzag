import React, { useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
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

const LaplaceVisualizer = ({ poles, zeros }) => {
  return (
    <group>
        <gridHelper args={[20, 20, 0x444444, 0x222222]} rotation={[Math.PI/2, 0, 0]} />
        
        {poles.map((p, i) => (
          <group key={`p-${i}`}>
            <mesh position={[p[0], p[1], 0]}>
                <cylinderGeometry args={[0.1, 0.5, 5, 32]} />
                <meshStandardMaterial color="#ff003c" wireframe />
            </mesh>
            <Text position={[p[0], p[1] - 3, 0]} fontSize={0.5} color="#ff003c">
              Pole ({p[0]}{p[1] >= 0 ? '+' : ''}{p[1]}j)
            </Text>
          </group>
        ))}
        
        {zeros.map((z, i) => (
          <group key={`z-${i}`}>
            <mesh position={[z[0], z[1], 0]}>
                <coneGeometry args={[0.5, 2, 32]} />
                <meshStandardMaterial color="#00f0ff" wireframe />
            </mesh>
            <Text position={[z[0], z[1] - 1.5, 0]} fontSize={0.5} color="#00f0ff">
              Zero ({z[0]}{z[1] >= 0 ? '+' : ''}{z[1]}j)
            </Text>
          </group>
        ))}
        
        {/* Real and Imaginary Axes */}
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI/2]}>
             <cylinderGeometry args={[0.02, 0.02, 20, 8]} />
             <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0, 0]}>
             <cylinderGeometry args={[0.02, 0.02, 20, 8]} />
             <meshBasicMaterial color="#ffffff" />
        </mesh>
        <Text position={[9, 0.5, 0]} fontSize={0.5}>Real (σ)</Text>
        <Text position={[0.5, 9, 0]} fontSize={0.5}>Imag (jω)</Text>
    </group>
  );
};

const Laplace = () => {
  const [system, setSystem] = useState({ poles: [[-2, 0]], zeros: [[2, 0]] });

  return (
    <>
      <div className="canvas-container">
        <Canvas camera={{ position: [5, 5, 10], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <MouseRotationGroup>
            <LaplaceVisualizer poles={system.poles} zeros={system.zeros} />
          </MouseRotationGroup>
          <OrbitControls />
        </Canvas>
      </div>

      <div className="ui-overlay ui-content">
        <div style={{ padding: '2rem', pointerEvents: 'none' }}>
          <h1 className="hero-title" style={{ fontSize: '2.5rem', textAlign: 'left', marginBottom: '0.5rem' }}>Laplace Transform</h1>
          <p className="hero-subtitle" style={{ textAlign: 'left', margin: 0 }}>Explore system stability in the complex s-plane with poles and zeros.</p>
        </div>
        
        <div className="controls-panel glass-panel ui-content">
          <button className="btn" onClick={() => setSystem({ poles: [[-2, 0]], zeros: [] })}>Stable Lowpass</button>
          <button className="btn" onClick={() => setSystem({ poles: [[1, 0], [2, 0]], zeros: [[-1, 0]] })}>Unstable System</button>
          <button className="btn" onClick={() => setSystem({ poles: [[0, 3], [0, -3]], zeros: [] })}>Pure Oscillator</button>
          <button className="btn" onClick={() => setSystem({ poles: [[-1, 2], [-1, -2]], zeros: [[0, 0]] })}>Damped Osc.</button>
        </div>
      </div>
    </>
  );
};

export default Laplace;
