import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows, Float } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import HeroScene from './HeroScene';

/**
 * Hero 3D composition — floating fashion-inspired forms with studio
 * lighting. Renders an elegant static fallback while loading and on
 * devices where 3D is skipped (reduced motion / low power).
 */
export function Hero3D() {
  const reduce = useReducedMotion();
  const [allow3D, setAllow3D] = useState(false);

  useEffect(() => {
    if (reduce) return;
    // Skip 3D on low-power devices / small screens for performance.
    const cores = navigator.hardwareConcurrency ?? 4;
    const small = window.innerWidth < 640;
    if (cores >= 4 && !small) {
      const timer = setTimeout(() => setAllow3D(true), 250);
      return () => clearTimeout(timer);
    }
  }, [reduce]);

  return (
    <div className="absolute inset-0" aria-hidden="true">
      {allow3D ? (
        <Suspense fallback={<HeroFallback />}>
          <Canvas
            shadows
            dpr={[1, 1.8]}
            camera={{ position: [0, 0.2, 6.2], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            frameloop={reduce ? 'demand' : 'always'}
          >
            <ambientLight intensity={0.55} />
            <directionalLight position={[4, 6, 5]} intensity={1.35} castShadow />
            <directionalLight position={[-5, 3, -4]} intensity={0.4} color="#E5D3A8" />
            <Float speed={1.2} rotationIntensity={0.35} floatIntensity={0.6}>
              <HeroScene />
            </Float>
            <ContactShadows position={[0, -2.1, 0]} opacity={0.35} scale={11} blur={2.6} far={4} />
            <Environment preset="studio" />
          </Canvas>
        </Suspense>
      ) : (
        <HeroFallback />
      )}
    </div>
  );
}

function HeroFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="animate-float-slow relative">
        <div className="h-52 w-40 rotate-6 rounded-2xl bg-gradient-to-br from-ink-soft to-ink-deep shadow-2xl" />
        <div className="absolute -left-16 top-10 h-32 w-24 -rotate-12 rounded-2xl bg-gradient-to-br from-beige to-beige-dark shadow-xl" />
        <div className="absolute -right-14 bottom-0 h-24 w-24 rotate-45 rounded-full bg-gradient-to-br from-gold-light to-gold-dark shadow-xl" />
      </div>
    </div>
  );
}
