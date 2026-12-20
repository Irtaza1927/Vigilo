// the sentinel orb: vigilo's signature interactive 3d element.
// a glowing core coloured by the grade, a wireframe shell, orbit rings and one satellite per check,
// each satellite coloured by that check's status.
// interaction: drag or flick to spin it (with inertia), hover to energise it, click to send a pulse,
// and point at a satellite to see which check it is. it spins faster while a scan runs.
// if webgl is not available, a lightweight svg version is shown instead.

import { Component, useCallback, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

/** one satellite: its colour and the label shown on hover. */
export interface OrbDot {
  color: string;
  label: string;
}

export interface OrbProps {
  color: string;
  dots: OrbDot[];
  scanning?: boolean;
  className?: string;
  interactive?: boolean;
  hint?: boolean;
  /** index of a satellite whose on-screen position is reported every frame, for attaching labels to it. */
  anchorIndex?: number;
  /** receives the anchored satellite's position in percent of the orb box, and whether it is behind the core. */
  onAnchor?: (xPercent: number, yPercent: number, behind: boolean) => void;
}

const tmp = new THREE.Vector3();

/** shared, mutable motion state. kept in a ref so pointer input never re-renders the scene. */
interface Motion {
  velY: number;
  velX: number;
  tiltX: number;
  hover: boolean;
  dragging: boolean;
  pulse: number;
}

const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** the whole scene, spun by user input and by its own idle rotation. */
function Scene({ color, dots, scanning, motion, onHoverDot, anchorIndex, onAnchor }: { color: string; dots: OrbDot[]; scanning: boolean; motion: React.RefObject<Motion>; onHoverDot: (i: number | null, e?: ThreeEvent<PointerEvent>) => void; anchorIndex?: number; onAnchor?: OrbProps['onAnchor'] }) {
  const world = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  const shell = useRef<THREE.Mesh>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const sats = useRef<THREE.Group>(null);
  const satRefs = useRef<(THREE.Group | null)[]>([]);
  const [hovered, setHovered] = useState<number | null>(null);
  const idle = useRef(0.22);

  useFrame((state, delta) => {
    const m = motion.current;
    if (!m || !world.current || !inner.current) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // idle speed eases towards a target: faster when hovered or scanning
    const target = reducedMotion ? 0 : scanning ? 1.8 : m.hover ? 0.6 : 0.22;
    idle.current += (target - idle.current) * Math.min(1, dt * 3);

    // user flicks add velocity that decays smoothly (inertia)
    if (!m.dragging) {
      m.velY *= Math.pow(0.12, dt);
      m.velX *= Math.pow(0.12, dt);
      m.tiltX *= Math.pow(0.4, dt);
    }
    world.current.rotation.y += (idle.current + m.velY) * dt;
    m.tiltX = THREE.MathUtils.clamp(m.tiltX + m.velX * dt, -0.6, 0.6);
    world.current.rotation.x = m.tiltX + (reducedMotion ? 0 : Math.sin(t * 0.35) * 0.12);

    // click pulse fades out over about a second
    m.pulse = Math.max(0, m.pulse - dt * 1.6);
    const breathe = reducedMotion ? 0 : Math.sin(t * (scanning ? 7 : 1.4)) * (scanning ? 0.06 : 0.025);
    inner.current.scale.setScalar(1 + breathe + m.pulse * 0.35);
    if (shell.current) shell.current.scale.setScalar(1 + m.pulse * 0.18);
    const mat = inner.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 0.55 + m.pulse * 1.2 + (m.hover ? 0.15 : 0);

    if (!reducedMotion) {
      if (ringA.current) ringA.current.rotation.z += dt * (scanning ? 1.2 : 0.15 + m.velY * 0.2);
      if (ringB.current) ringB.current.rotation.z -= dt * (scanning ? 0.9 : 0.1 + m.velY * 0.15);
      if (sats.current) sats.current.rotation.y -= dt * (scanning ? 1.4 : 0.3);
    }

    // report where the anchored satellite is on screen, so an html label line can follow it
    const anchor = anchorIndex !== undefined ? satRefs.current[anchorIndex] : null;
    if (anchor && onAnchor) {
      anchor.getWorldPosition(tmp);
      const behind = tmp.z < -0.3;
      tmp.project(state.camera);
      onAnchor(((tmp.x + 1) / 2) * 100, ((1 - tmp.y) / 2) * 100, behind);
    }
  });

  return (
    <group ref={world}>
      <mesh ref={shell}>
        <icosahedronGeometry args={[1.3, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.28} />
      </mesh>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.8, 2]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.3} metalness={0.5} flatShading />
      </mesh>
      <mesh ref={ringA} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[2.05, 0.008, 8, 160]} />
        <meshBasicMaterial color="#5eead4" transparent opacity={0.45} />
      </mesh>
      <mesh ref={ringB} rotation={[Math.PI / 1.7, 0.4, 0]}>
        <torusGeometry args={[2.35, 0.006, 8, 160]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.35} />
      </mesh>
      <group ref={sats} rotation={[0.35, 0, 0]}>
        {dots.map((d, i) => {
          const angle = (i / Math.max(1, dots.length)) * Math.PI * 2;
          const active = hovered === i;
          return (
            <group
              key={i}
              ref={(el) => {
                satRefs.current[i] = el;
              }}
              position={[Math.cos(angle) * 2.05, Math.sin(angle * 2) * 0.12, Math.sin(angle) * 2.05]}
            >
              <mesh scale={active ? 1.9 : 1}>
                <sphereGeometry args={[0.085, 18, 18]} />
                <meshBasicMaterial color={d.color} />
              </mesh>
              {/* a larger invisible sphere makes the small satellite easy to point at */}
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHovered(i);
                  onHoverDot(i, e);
                }}
                onPointerMove={(e) => onHoverDot(i, e)}
                onPointerOut={() => {
                  setHovered(null);
                  onHoverDot(null);
                }}
              >
                <sphereGeometry args={[0.26, 10, 10]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
      </group>
      <Dust />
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
    if (ref.current && !reducedMotion) ref.current.rotation.y -= delta * 0.05;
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
      {dots.map((d, i) => {
        const a = (i / Math.max(1, dots.length)) * Math.PI * 2;
        return (
          <circle key={i} cx={100 + Math.cos(a) * 72} cy={100 + Math.sin(a) * 72} r="4" fill={d.color}>
            <title>{d.label}</title>
          </circle>
        );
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

/** renders the interactive orb with automatic fallback. */
export function SentinelOrb(props: OrbProps) {
  const { interactive = true, hint = false } = props;
  const supported = useMemo(hasWebGL, []);
  const wrap = useRef<HTMLDivElement>(null);
  const motion = useRef<Motion>({ velY: 0, velX: 0, tiltX: 0, hover: false, dragging: false, pulse: 0 });
  const last = useRef({ x: 0, y: 0, t: 0, moved: 0 });
  const [tip, setTip] = useState<{ label: string; x: number; y: number } | null>(null);
  const [grabbing, setGrabbing] = useState(false);

  /** starts a drag. */
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    motion.current.dragging = true;
    last.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    setGrabbing(true);
  };

  /** spins the orb while dragging, turning pointer speed into rotation speed. */
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || !motion.current.dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - last.current.t) / 1000;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    motion.current.velY = THREE.MathUtils.clamp((dx / dt) * 0.012, -14, 14);
    motion.current.velX = THREE.MathUtils.clamp((dy / dt) * 0.006, -6, 6);
    last.current = { x: e.clientX, y: e.clientY, t: now, moved: last.current.moved + Math.abs(dx) + Math.abs(dy) };
  };

  /** ends a drag. a click without movement sends a pulse through the core. */
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    motion.current.dragging = false;
    if (last.current.moved < 4) motion.current.pulse = 1;
    setGrabbing(false);
  };

  /** shows or hides the satellite label next to the cursor. */
  const onHoverDot = useCallback(
    (i: number | null, e?: ThreeEvent<PointerEvent>) => {
      if (i === null || !e || !wrap.current) {
        setTip(null);
        return;
      }
      const rect = wrap.current.getBoundingClientRect();
      setTip({ label: props.dots[i]?.label ?? '', x: e.nativeEvent.clientX - rect.left, y: e.nativeEvent.clientY - rect.top });
    },
    [props.dots],
  );

  const fallback = <FlatOrb {...props} />;
  return (
    <div
      ref={wrap}
      className={`select-none ${/\b(absolute|fixed)\b/.test(props.className ?? '') ? '' : 'relative'} ${props.className ?? ''}`}
      style={{ cursor: interactive ? (grabbing ? 'grabbing' : 'grab') : 'default', touchAction: 'pan-y' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerEnter={() => (motion.current.hover = true)}
      onPointerLeave={() => {
        motion.current.hover = false;
        setTip(null);
      }}
      role="img"
      aria-label={`Security orb with ${props.dots.length} checks`}
    >
      {supported ? (
        <OrbBoundary fallback={fallback}>
          <Canvas camera={{ position: [0, 0, 5.6], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}>
            <ambientLight intensity={0.35} />
            <pointLight position={[4, 4, 5]} intensity={40} color="#ffffff" />
            <pointLight position={[-4, -2, -3]} intensity={18} color="#a78bfa" />
            <Scene color={props.color} dots={props.dots} scanning={!!props.scanning} motion={motion} onHoverDot={onHoverDot} anchorIndex={props.anchorIndex} onAnchor={props.onAnchor} />
          </Canvas>
        </OrbBoundary>
      ) : (
        fallback
      )}
      {tip && tip.label && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[130%] rounded-lg border border-white/10 bg-ink-900/90 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-ink-100 shadow-lg backdrop-blur" style={{ left: tip.x, top: tip.y }}>
          {tip.label}
        </div>
      )}
      {hint && interactive && <div className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[11px] text-ink-400">Drag to spin it</div>}
    </div>
  );
}
