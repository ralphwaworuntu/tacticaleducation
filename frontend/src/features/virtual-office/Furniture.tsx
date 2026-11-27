import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { MEETING, THEME, type QualityProfile, type StationExtra } from './officeConfig';
import { G, mat } from './shared';
import { labelTexture } from './labels';
import { visualFor } from './statusVisuals';

type Q = { quality: QualityProfile };

export function Chair({ x, z, rot = 0, big = false }: { x: number; z: number; rot?: number; big?: boolean }) {
  const s = big ? 1.2 : 1;
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh geometry={G.cylinderLow} material={mat(THEME.silverDark, { metalness: 0.6 })} scale={[0.06, 0.4, 0.06]} position={[0, 0.25, 0]} />
      <mesh geometry={G.cylinderLow} material={mat('#1b2433')} scale={[0.52, 0.04, 0.52]} position={[0, 0.04, 0]} />
      <mesh geometry={G.box} material={mat('#16233f', { roughness: 0.8 })} scale={[0.46 * s, 0.07, 0.46 * s]} position={[0, 0.47, 0]} castShadow />
      <mesh geometry={G.box} material={mat('#16233f', { roughness: 0.8 })} scale={[0.46 * s, 0.5 * s, 0.06]} position={[0, 0.76, -0.22 * s]} castShadow />
      <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.6, roughness: 0.3 })} scale={[0.46 * s, 0.02, 0.07]} position={[0, 1.02 * s, -0.22 * s]} />
    </group>
  );
}

function Hologram({ x, y, z, color }: { x: number; y: number; z: number; color: string }) {
  const bars = [useRef<Mesh>(null), useRef<Mesh>(null), useRef<Mesh>(null)];
  useFrame(state => {
    const t = state.clock.elapsedTime;
    bars.forEach((bar, index) => { if (bar.current) bar.current.scale.y = 0.18 + Math.abs(Math.sin(t * 1.6 + index * 1.3)) * 0.34; });
  });
  return (
    <group position={[x, y, z]}>
      {bars.map((bar, index) => (
        <mesh key={index} ref={bar} geometry={G.box} position={[(index - 1) * 0.12, 0, 0]} scale={[0.07, 0.3, 0.07]}>
          <meshBasicMaterial color={color} transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}

type Workstation = Q & {
  deskX: number; deskZ: number; status: string; extra?: StationExtra; showProps: boolean;
};

export function Workstation({ deskX: x, deskZ: z, status, extra, quality, showProps }: Workstation) {
  const visual = visualFor(status);
  const off = status === 'Nonaktif';
  const screen = off ? '#0a0f18' : visual.color;
  const seatZ = z - 0.55;
  return (
    <group>
      <mesh geometry={G.box} material={mat(THEME.navy, { roughness: 0.4, metalness: 0.2 })} scale={[1.3, 0.05, 0.75]} position={[x, 0.725, z]} castShadow={quality.shadows} receiveShadow />
      <mesh geometry={G.box} material={mat(THEME.navyMid)} scale={[0.04, 0.7, 0.68]} position={[x - 0.6, 0.35, z]} />
      <mesh geometry={G.box} material={mat(THEME.navyMid)} scale={[0.04, 0.7, 0.68]} position={[x + 0.6, 0.35, z]} />
      <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[1.3, 0.014, 0.014]} position={[x, 0.752, z + 0.375]} />
      <mesh geometry={G.box} material={mat('#10151f')} scale={[0.42, 0.014, 0.14]} position={[x, 0.757, z - 0.12]} />
      <Chair x={x} z={seatZ} rot={0} />
      <group position={[x + 0.45, 0.75, z - 0.1]} rotation={[0, -2.356, 0]}>
        <mesh geometry={G.cylinderLow} material={mat('#10151f')} scale={[0.14, 0.012, 0.14]} position={[0, 0.006, 0]} />
        <mesh geometry={G.box} material={mat('#10151f')} scale={[0.03, 0.2, 0.03]} position={[0, 0.1, 0]} />
        <mesh geometry={G.box} material={mat('#10151f')} scale={[0.58, 0.34, 0.03]} position={[0, 0.34, 0]} castShadow={quality.shadows} />
        <mesh position={[0, 0.34, 0.017]}>
          <planeGeometry args={[0.54, 0.3]} />
          <meshStandardMaterial color={screen} emissive={screen} emissiveIntensity={off ? 0 : 0.9} />
        </mesh>
      </group>
      {status === 'Melakukan analisis' && <Hologram x={x + 0.95} y={1.0} z={z - 0.15} color={visual.color} />}
      {showProps && extra === 'servers' && (
        <group position={[x + 2.1, 0, z - 0.7]}>
          <mesh geometry={G.box} material={mat('#10151f', { metalness: 0.4 })} scale={[0.7, 1.9, 0.7]} position={[0, 0.95, 0]} castShadow={quality.shadows} />
          {[0.35, 0.7, 1.05, 1.4, 1.7].map(h => (
            <mesh key={h} geometry={G.box} material={mat('#22d3ee', { emissive: '#22d3ee', emissiveIntensity: 0.9 })} scale={[0.5, 0.03, 0.01]} position={[0, h, 0.355]} />
          ))}
        </group>
      )}
      {showProps && extra === 'studio' && (
        <group position={[x - 1.8, 0, z - 0.6]}>
          <mesh geometry={G.cylinderLow} material={mat(THEME.silverDark, { metalness: 0.6 })} scale={[0.04, 1.5, 0.04]} position={[0, 0.75, 0]} />
          <mesh geometry={G.torus} material={mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.9 })} scale={[0.7, 0.7, 4]} position={[0, 1.55, 0.05]} />
          <mesh geometry={G.box} material={mat('#10151f')} scale={[0.5, 0.34, 0.03]} position={[0.9, 1.15, -0.1]} />
        </group>
      )}
      {showProps && extra === 'executive' && (
        <group position={[x - 0.5, 0.75, z + 0.1]}>
          <mesh geometry={G.sphere} material={mat(THEME.gold, { metalness: 0.8, roughness: 0.25 })} scale={0.09} position={[0, 0.14, 0]} />
          <mesh geometry={G.cylinderLow} material={mat(THEME.silverDark, { metalness: 0.6 })} scale={[0.1, 0.05, 0.1]} position={[0, 0.02, 0]} />
        </group>
      )}
    </group>
  );
}

export function MeetingTable({ quality, showProps }: Q & { showProps: boolean }) {
  const [cx, cz] = MEETING.center;
  const [w, d] = MEETING.size;
  const plate = labelTexture('RAPAT', { width: 256, height: 64, bg: '#0b1f45', fg: '#f1d98f', border: '#d4af37' });
  return (
    <group>
      <mesh geometry={G.box} material={mat(THEME.navy, { roughness: 0.35, metalness: 0.25 })} scale={[w, 0.06, d]} position={[cx, 0.74, cz]} castShadow={quality.shadows} receiveShadow />
      <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[w, 0.012, 0.012]} position={[cx, 0.772, cz + d / 2]} />
      <mesh geometry={G.cylinderLow} material={mat(THEME.navyMid)} scale={[0.5, 0.7, 0.5]} position={[cx, 0.35, cz]} />
      {MEETING.seats.map(([sx, sz]) => <Chair key={sx} x={sx} z={sz} rot={0} />)}
      {showProps && [4.9, 5.9, 6.8].map(sx => <Chair key={`f${sx}`} x={sx} z={cz + 1.0} rot={Math.PI} />)}
      <mesh position={[cx, 1.9, -4.38]}>
        <planeGeometry args={[2.6, 1.2]} />
        <meshStandardMaterial color="#0a1a3a" emissive="#14306b" emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[cx, 2.62, -4.37]}>
        <planeGeometry args={[0.9, 0.22]} />
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function DirectorOffice({ quality }: Q) {
  const plate = labelTexture('DIREKTUR', { width: 320, height: 80, bg: '#0b1f45', fg: '#f1d98f', border: '#d4af37' });
  return (
    <group>
      <mesh geometry={G.box} material={mat('#1b2433', { roughness: 0.35, metalness: 0.25 })} scale={[2.1, 0.06, 0.95]} position={[-5.9, 0.73, -2.8]} castShadow={quality.shadows} receiveShadow />
      <mesh geometry={G.box} material={mat(THEME.navyMid)} scale={[0.06, 0.7, 0.9]} position={[-6.85, 0.35, -2.8]} />
      <mesh geometry={G.box} material={mat(THEME.navyMid)} scale={[0.06, 0.7, 0.9]} position={[-4.95, 0.35, -2.8]} />
      <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[2.1, 0.014, 0.014]} position={[-5.9, 0.762, -2.32]} />
      <mesh position={[-5.9, 0.9, -2.36]} rotation={[-0.35, 0, 0]}>
        <planeGeometry args={[0.5, 0.125]} />
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
      <Chair x={-5.9} z={-3.5} rot={0} big />
      <mesh geometry={G.box} material={mat('#14306b', { roughness: 0.9 })} scale={[2.0, 0.4, 0.8]} position={[-6.2, 0.2, 1.0]} />
      <mesh geometry={G.box} material={mat('#14306b', { roughness: 0.9 })} scale={[2.0, 0.55, 0.16]} position={[-6.2, 0.55, 0.62]} />
      <mesh geometry={G.box} material={mat('#e9edf5')} scale={[1.0, 0.03, 0.7]} position={[-6.2, 0.3, 2.1]} />
      <mesh position={[-5.9, 2.0, -4.38]}>
        <planeGeometry args={[1.8, 0.9]} />
        <meshStandardMaterial color="#0a1a3a" emissive={THEME.gold} emissiveIntensity={0.18} />
      </mesh>
    </group>
  );
}

export function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={G.cylinderLow} material={mat('#e9edf5')} scale={[0.34, 0.4, 0.34]} position={[0, 0.2, 0]} />
      <mesh geometry={G.sphereLow} material={mat('#2d6a4f', { roughness: 0.9 })} scale={[0.34, 0.42, 0.34]} position={[0, 0.7, 0]} />
    </group>
  );
}
