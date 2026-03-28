import React, { useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Ring } from '@react-three/drei';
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

const ZTransformVisualizer = ({ poles }) => {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}> {/* Lay flat for typical z-plane view */}
        <gridHelper args={[10, 20, 0x444444, 0x222222]} />
        
        {/* Unit Circle (stability boundary) */}
        <Ring args={[2.95, 3.05, 64]} rotation={[0, 0, 0]}>
             <meshBasicMaterial color="#00ff00" side={2} />
        </Ring>
        <Text position={[3.5, 3.5, 0]} rotation={[Math.PI/2, 0, 0]} fontSize={0.4} color="#00ff00">|z| = 1</Text>
        
        {poles.map((p, i) => (
          <group key={`p-${i}`} position={[p[0]*3, p[1]*3, 0]} rotation={[Math.PI/2, 0, 0]}>
            <mesh>
                <cylinderGeometry args={[0.05, 0.2, 2, 16]} />
                <meshStandardMaterial color="#ff003c" />
            </mesh>
            <Text position={[0, -1.2, 0]} fontSize={0.3} color="#ff003c">
              Pole ({p[0]}{p[1] >= 0 ? '+' : ''}{p[1]}j)
            </Text>
          </group>
        ))}
        
        {/* Real and Imaginary Axes */}
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI/2]}>
             <cylinderGeometry args={[0.02, 0.02, 10, 8]} />
             <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0, 0]}>
             <cylinderGeometry args={[0.02, 0.02, 10, 8]} />
             <meshBasicMaterial color="#ffffff" />
        </mesh>
        <Text position={[4.5, 0.2, 0]} rotation={[Math.PI/2, 0, 0]} fontSize={0.3}>Re</Text>
        <Text position={[0.2, -4.5, 0]} rotation={[Math.PI/2, 0, 0]} fontSize={0.3}>Im</Text>
    </group>
  );
};

const ZTransform = () => {
  const [poles, setPoles] = useState([[0.5, 0.5], [0.5, -0.5]]); // Scaled so unit circle is r=3

  return (
    <>
      <div className="canvas-container">
        <Canvas camera={{ position: [0, 8, 4], fov: 50 }}>
          <color attach="background" args={['#050505']} />
          <ambientLight intensity={1} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <MouseRotationGroup>
            <ZTransformVisualizer poles={poles} />
          </MouseRotationGroup>
          <OrbitControls />
        </Canvas>
      </div>

      <div className="ui-overlay ui-content">
        <div style={{ padding: '2rem', pointerEvents: 'none' }}>
          <h1 className="hero-title" style={{ fontSize: '2.5rem', textAlign: 'left', marginBottom: '0.5rem' }}>Z-Transform</h1>
          <p className="hero-subtitle" style={{ textAlign: 'left', margin: 0 }}>Discrete systems on the complex z-plane. Stability is defined by the unit circle.</p>
        </div>
        
        <div className="controls-panel glass-panel ui-content">
          <button className="btn" onClick={() => setPoles([[0.5, 0.5], [0.5, -0.5]])}>Stable System</button>
          <button className="btn" onClick={() => setPoles([[1.2, 0], [-1.5, 0]])}>Unstable System</button>
          <button className="btn" onClick={() => setPoles([[0, 1], [0, -1]])}>Marginally Stable</button>
          <button className="btn" onClick={() => setPoles([[0, 0], [0, 0]])}>Finite Impulse Resp.</button>
        </div>
      </div>
    </>
  );
};

export default ZTransform;
