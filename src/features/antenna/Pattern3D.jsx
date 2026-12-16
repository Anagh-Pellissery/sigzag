import React, { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { radiationIntensity } from './antennaMath';

const THETA_STEPS = 60;
const PHI_STEPS = 96;

function buildPattern(type, params, scale) {
  const power = [];
  let peak = 1e-12;
  for (let i = 0; i <= THETA_STEPS; i += 1) {
    const theta = (i / THETA_STEPS) * Math.PI;
    for (let j = 0; j <= PHI_STEPS; j += 1) {
      const value = radiationIntensity(type, theta, (j / PHI_STEPS) * Math.PI * 2, params);
      power.push(value);
      peak = Math.max(peak, value);
    }
  }
  const positions = new Float32Array(power.length * 3);
  const colors = new Float32Array(power.length * 3);
  const color = new THREE.Color();
  power.forEach((value, index) => {
    const i = Math.floor(index / (PHI_STEPS + 1));
    const j = index % (PHI_STEPS + 1);
    const theta = (i / THETA_STEPS) * Math.PI;
    const phi = (j / PHI_STEPS) * Math.PI * 2;
    const relative = value / peak;
    const level = scale === 'db' ? Math.max(0, (10 * Math.log10(Math.max(relative, 1e-9)) + 30) / 30) : Math.sqrt(relative);
    const r = 2.2 * level;
    // The antenna's z axis points up on screen (three.js y).
    positions.set([r * Math.sin(theta) * Math.cos(phi), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(phi)], index * 3);
    color.setHSL(0.62 - 0.5 * level, 0.95, 0.32 + 0.26 * level);
    colors.set([color.r, color.g, color.b], index * 3);
  });
  const indices = [];
  for (let i = 0; i < THETA_STEPS; i += 1) {
    for (let j = 0; j < PHI_STEPS; j += 1) {
      const a = i * (PHI_STEPS + 1) + j;
      const b = a + PHI_STEPS + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

function Radiator({ type, params }) {
  if (type === 'dipole') return <mesh><cylinderGeometry args={[0.025, 0.025, Math.min(2.6, 2.6 * (params.lengthWavelengths ?? 0.5)), 12]} /><meshBasicMaterial color="#ffffff" /></mesh>;
  if (type === 'patch') {
    // Drawn to scale: 2.2 scene units per free-space wavelength; length along x (E-plane), width across it.
    const length = 2.2 * (params.lengthWavelengths ?? 0.29);
    const width = 2.2 * (params.widthWavelengths ?? 0.4);
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}><circleGeometry args={[2.4, 64]} /><meshBasicMaterial color="#1d2630" transparent opacity={0.55} side={THREE.DoubleSide} /></mesh>
        <mesh><boxGeometry args={[length, 0.02, width]} /><meshBasicMaterial color="#ffbf48" /></mesh>
        <mesh position={[-length / 2 + length * 0.18, 0.012, 0]}><sphereGeometry args={[0.03, 12, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
      </group>
    );
  }
  return <mesh><sphereGeometry args={[0.05, 16, 16]} /><meshBasicMaterial color="#ffffff" /></mesh>;
}

export default function Pattern3D({ type, params, scale }) {
  const geometry = useMemo(() => buildPattern(type, params, scale), [type, params, scale]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <div className="ant-canvas" role="img" aria-label={`Three-dimensional radiation pattern of the ${type} antenna. Drag to rotate.`}>
      <Canvas camera={{ position: [3.6, 2.6, 4.2], fov: 42 }}>
        <mesh geometry={geometry}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} transparent opacity={0.78} />
        </mesh>
        <mesh geometry={geometry}>
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.07} />
        </mesh>
        <Radiator type={type} params={params} />
        <axesHelper args={[2.9]} />
        <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.9} minDistance={3} maxDistance={11} />
      </Canvas>
      <span className="ant-canvas-hint">{type === 'patch' ? 'dark disc = ground plane · ' : ''}drag to rotate · scroll to zoom</span>
    </div>
  );
}
