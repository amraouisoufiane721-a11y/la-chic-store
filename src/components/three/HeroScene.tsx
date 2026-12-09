import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

const GOLD = '#C9A96A';
const INK = '#1A1A1C';
const BEIGE = '#E4DCCB';

function useIdlePhase(seed: number) {
  return useMemo(
    () => ({
      seed,
      speed: 0.5 + (seed % 7) * 0.09,
      amp: 0.14 + (seed % 5) * 0.05,
    }),
    [seed]
  );
}

/** Abstract "fabric loop" — a torus inspired by a draped hoodie drawstring. */
function FabricLoop({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const phase = useIdlePhase(position[0] * 10 + position[1]);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    mesh.current.rotation.z = Math.sin(t * 0.4 * phase.speed + phase.seed) * 0.3;
    mesh.current.rotation.y = t * 0.12 * phase.speed;
  });
  return (
    <mesh ref={mesh} position={position} scale={scale} castShadow>
      <torusGeometry args={[0.62, 0.13, 32, 96]} />
      <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.28} />
    </mesh>
  );
}

/** A softly rounded cube suggesting a folded knit / clothing block. */
function FoldedBlock({ position, scale = 1, color = INK }: {
  position: [number, number, number];
  scale?: number;
  color?: string;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const phase = useIdlePhase(position[1] * 7 + position[2] * 3);
  useFrame(({ clock, pointer }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    mesh.current.position.y = position[1] + Math.sin(t * 0.6 * phase.speed + phase.seed) * phase.amp;
    mesh.current.rotation.x = Math.sin(t * 0.3 + phase.seed) * 0.18 + pointer.y * 0.06;
    mesh.current.rotation.y = t * 0.18 * phase.speed + pointer.x * 0.1;
  });
  return (
    <mesh ref={mesh} position={position} scale={scale} castShadow>
      <boxGeometry args={[0.9, 1.15, 0.28]} />
      <meshStandardMaterial color={color} roughness={0.62} metalness={0.08} />
    </mesh>
  );
}

/** A matte capsule — echoes a rolled tee or a sleeve. */
function SoftCapsule({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const phase = useIdlePhase(position[0] + position[1] * 5);
  useFrame(({ clock, pointer }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    mesh.current.position.y = position[1] + Math.sin(t * 0.5 * phase.speed + phase.seed) * phase.amp;
    mesh.current.rotation.z = Math.sin(t * 0.25 + phase.seed) * 0.22;
    mesh.current.rotation.x = pointer.y * 0.08;
  });
  return (
    <mesh ref={mesh} position={position} scale={scale} castShadow>
      <capsuleGeometry args={[0.22, 1.1, 8, 24]} />
      <meshStandardMaterial color={BEIGE} roughness={0.75} metalness={0.04} />
    </mesh>
  );
}

/** A brushed-metal ring — brand accent, echoes a watch or belt buckle. */
function MetalRing({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ clock, pointer }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    mesh.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.3) * 0.15;
    mesh.current.rotation.y = t * 0.22 + pointer.x * 0.15;
  });
  return (
    <mesh ref={mesh} position={position} scale={scale}>
      <torusGeometry args={[0.55, 0.05, 24, 96]} />
      <meshStandardMaterial color="#D8C08E" metalness={1} roughness={0.18} />
    </mesh>
  );
}

function CameraDrift({ enabled }: { enabled: boolean }) {
  useFrame(({ camera, clock, pointer }) => {
    if (!enabled) return;
    const t = clock.getElapsedTime();
    camera.position.x = pointer.x * 0.9;
    camera.position.y = 0.2 + pointer.y * 0.5;
    camera.position.z = 6.2 + Math.sin(t * 0.25) * 0.25;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function HeroScene({ quality = 'high' }: { quality?: 'high' | 'low' }) {
  const reduce = useReducedMotion();
  return (
    <>
      <CameraDrift enabled={!reduce && quality === 'high'} />
      {!reduce && (
        <>
          <FabricLoop position={[-2.4, 0.7, -0.6]} scale={0.9} />
          <MetalRing position={[2.5, 1.15, -1]} scale={0.85} />
          <SoftCapsule position={[-1.15, -1.15, 0.4]} scale={0.95} />
        </>
      )}
      <FoldedBlock position={[0, 0.1, 0]} scale={1.25} color={INK} />
      <FoldedBlock position={[1.35, -0.85, 0.9]} scale={0.8} color={BEIGE} />
      <FoldedBlock position={[-1.5, -0.5, 1]} scale={0.62} color={GOLD} />
      <FabricLoop position={[1.7, 0.9, 1.2]} scale={0.55} />
      <SoftCapsule position={[0.4, 1.5, -0.8]} scale={0.7} />
      <MetalRing position={[-2.9, -1.2, -0.4]} scale={0.6} />
    </>
  );
}
