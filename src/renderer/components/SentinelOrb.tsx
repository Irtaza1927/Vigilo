// the sentinel orb: vigilo's signature 3d element.
// a glowing core coloured by the grade, a wireframe shell, orbit rings and one satellite per check,
// each satellite coloured by that check's status. it spins faster while a scan runs.
// if webgl is not available, a lightweight svg version is shown instead.

import { Component, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface OrbProps {
  color: string;
  dots: string[];
  scanning?: boolean;
  className?: string;
}

const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** the rotating core: an inner faceted sphere inside a wireframe shell. */
function Core({ color, scanning }: { color: string; scanning: boolean }) {
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (!group.current || !inner.current || reducedMotion) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.y += delta * (scanning ? 1.8 : 0.22);
    group.current.rotation.x = Math.sin(t * 0.35) * 0.18;
    inner.current.scale.setScalar(1 + Math.sin(t * (scanning ? 7 : 1.4)) * (scanning ? 0.06 : 0.025));
  });
  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[1.3, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.28} />
      </mesh>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.8, 2]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.3} metalness={0.5} flatShading />
      </mesh>
    </group>
  );
}

/** two thin tilted rings that orbit the core. */
function Rings({ scanning }: { scanning: boolean }) {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  useFrame((_s, delta) => {
    if (reducedMotion) return;
    if (a.current) a.current.rotation.z += delta * (scanning ? 1.2 : 0.15);
    if (b.current) b.current.rotation.z -= delta * (scanning ? 0.9 : 0.1);
  });
  return (
    <>
      <mesh ref={a} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[2.05, 0.008, 8, 160]} />
        <meshBasicMaterial color="#5eead4" transparent opacity={0.45} />
      </mesh>
      <mesh ref={b} rotation={[Math.PI / 1.7, 0.4, 0]}>
        <torusGeometry args={[2.35, 0.006, 8, 160]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.35} />
      </mesh>
    </>
  );
}

/** one small glowing satellite per check, placed evenly on an orbit. */
function Satellites({ dots, scanning }: { dots: string[]; scanning: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_s, delta) => {
    if (group.current && !reducedMotion) group.current.rotation.y -= delta * (scanning ? 1.4 : 0.3);
  });
  return (
    <group ref={group} rotation={[0.35, 0, 0]}>
      {dots.map((c, i) => {
        const angle = (i / Math.max(1, dots.length)) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 2.05, Math.sin(angle * 2) * 0.12, Math.sin(angle) * 2.05]}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshBasicMaterial color={c} />
          </mesh>
        );
      })}
    </group>
  );
}

/** a sparse shell of drifting particles for depth. */
function Dust() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      const r = 2.8 + Math.random() * 1.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, []);
  useFrame((_s, delta) => {
    if (ref.current && !reducedMotion) ref.current.rotation.y += delta * 0.03;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.02} color="#9aa2b6" transparent opacity={0.55} sizeAttenuation />
    </points>
  );
}

/** svg stand-in used when webgl cannot start. */
function FlatOrb({ color, dots }: OrbProps) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full">
      <defs>
        <radialGradient id="flat-core">
          <stop offset="0" stopColor={color} stopOpacity="0.9" />
          <stop offset="1" stopColor={color} stopOpacity="0.1" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="38" fill="url(#flat-core)" />
      <circle cx="100" cy="100" r="72" fill="none" stroke="#5eead4" strokeOpacity="0.4" />
      {dots.map((c, i) => {
        const a = (i / Math.max(1, dots.length)) * Math.PI * 2;
        return <circle key={i} cx={100 + Math.cos(a) * 72} cy={100 + Math.sin(a) * 72} r="4" fill={c} />;
      })}
    </svg>
  );
}

/** catches webgl start up errors and swaps in the flat orb. */
class OrbBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  /** marks the boundary as failed when a child throws. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** renders the 3d scene, or the fallback after an error. */
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** true when the browser can create a webgl context. */
function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** renders the orb with automatic fallback. */
export function SentinelOrb(props: OrbProps) {
  const supported = useMemo(hasWebGL, []);
  const fallback = <FlatOrb {...props} />;
  return (
    <div className={props.className} aria-hidden="true">
      {supported ? (
        <OrbBoundary fallback={fallback}>
          <Canvas camera={{ position: [0, 0, 5.6], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}>
            <ambientLight intensity={0.35} />
            <pointLight position={[4, 4, 5]} intensity={40} color="#ffffff" />
            <pointLight position={[-4, -2, -3]} intensity={18} color="#a78bfa" />
            <Core color={props.color} scanning={!!props.scanning} />
            <Rings scanning={!!props.scanning} />
            <Satellites dots={props.dots} scanning={!!props.scanning} />
            <Dust />
          </Canvas>
        </OrbBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
