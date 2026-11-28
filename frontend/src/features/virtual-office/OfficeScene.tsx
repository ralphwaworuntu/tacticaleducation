import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CameraControls, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import type { PerspectiveCamera } from 'three';
import { Building, type Focus } from './Building';
import {
  ISO, THEME, floorBase, isoPosition, roomsOf, stationOf, type QualityProfile, type RoomDef,
} from './officeConfig';
import type { StaffSnapshot } from '../director/api';
import { updateLod } from './lod';
import { releaseGraphics } from './shared';

type Positions = Map<string, { x: number; z: number }>;

function focusedFloorOf(focus: Focus): number | null {
  switch (focus.level) {
    case 'building': return null;
    case 'floor': case 'room': return focus.floor;
    case 'staff': return stationOf(focus.code)?.floor ?? null;
  }
}

/** Jarak kamera agar kotak (lebar x tinggi) muat dalam bidang pandang. */
function fitDistance(width: number, height: number, fovDeg: number, aspect: number) {
  const half = Math.tan((fovDeg * Math.PI) / 360);
  return Math.max(height / (2 * half), width / (2 * half * aspect));
}

/** Mengubah objek kamera three.js milik R3F di luar pohon komponen React (bukan state React). */
function applyFov(cam: PerspectiveCamera, fov: number) {
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}

function CameraRig({ focus, positions, reduced }: { focus: Focus; positions: RefObject<Positions>; reduced: boolean }) {
  const controls = useRef<CameraControls>(null);
  const { size, camera } = useThree();
  const first = useRef(true);
  const aspect = size.width / Math.max(size.height, 1);
  const portrait = aspect < 1;
  const fov = portrait ? 38 : ISO.fov;

  useEffect(() => {
    applyFov(camera as PerspectiveCamera, fov);
  }, [camera, fov]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    let target: [number, number, number];
    let distance: number;
    let elevation = ISO.elevation;
    let azimuth = ISO.azimuth;
    switch (focus.level) {
      case 'building':
        target = [1.2, 9.9, 0]; distance = fitDistance(23, 25.5, fov, aspect) * 1.08; break;
      case 'floor':
        target = [1.2, floorBase(focus.floor) + 1.3, -0.3]; distance = fitDistance(26, 12.5, fov, aspect); elevation = 0.62; break;
      case 'room': {
        const room = roomsOf(focus.floor).find(item => item.id === focus.roomId);
        const cx = room ? (room.x0 + room.x1) / 2 : 0;
        const width = room ? room.x1 - room.x0 : 6;
        target = [cx, floorBase(focus.floor) + 1.5, -1.0]; distance = fitDistance(width + 2.5, 5.2, fov, aspect); elevation = 0.5; break;
      }
      case 'staff': {
        const station = stationOf(focus.code);
        const at = positions.current.get(focus.code);
        const x = at?.x ?? station?.desk[0] ?? 0;
        const z = at?.z ?? (station ? station.desk[1] - 0.55 : 0);
        target = [x, floorBase(station?.floor ?? 1) + 1.1, z]; distance = portrait ? 8.2 : 6.6; elevation = 0.5; azimuth = 0.75; break;
      }
    }
    const [px, py, pz] = isoPosition(target, distance, azimuth, elevation);
    void c.setLookAt(px, py, pz, target[0], target[1], target[2], !first.current && !reduced);
    // Di layar potret, panel bawah menutup sebagian bawah kanvas: geser bidikan agar gedung tetap di bagian atas.
    // Di layar lebar, panel kanan menutup sisi kanan: geser bidikan ke kiri agar objek tidak tertutup.
    const sideShift = portrait ? 0 : focus.level === 'building' ? distance * 0.05 : focus.level === 'staff' ? distance * 0.07 : distance * 0.03;
    void c.setFocalOffset(sideShift, portrait ? distance * 0.16 : 0, 0, !first.current && !reduced);
    first.current = false;
  }, [focus, fov, aspect, portrait, positions, reduced]);

  // Kamera mengikuti personel yang sedang difokuskan saat ia berjalan.
  useFrame(() => {
    const c = controls.current;
    if (c) updateLod(c.distance);
    if (!c || focus.level !== 'staff') return;
    const at = positions.current.get(focus.code);
    const station = stationOf(focus.code);
    if (!at || !station) return;
    void c.moveTo(at.x, floorBase(station.floor) + 1.1, at.z, !reduced);
  });

  return (
    <CameraControls ref={controls} makeDefault minDistance={3.2} maxDistance={95} minPolarAngle={0.12} maxPolarAngle={1.5}
      minAzimuthAngle={-0.95} maxAzimuthAngle={2.2} smoothTime={0.38} draggingSmoothTime={0.12} dollyToCursor={false} />
  );
}

type SceneProps = {
  quality: QualityProfile; reduced: boolean; paused: boolean; focus: Focus; staff: Map<string, StaffSnapshot>;
  onPickFloor: (level: number) => void; onPickRoom: (room: RoomDef) => void; onPickStaff: (code: string) => void;
  onContextLost: () => void;
};

export default function OfficeScene({ quality, reduced, paused, focus, staff, onPickFloor, onPickRoom, onPickStaff, onContextLost }: SceneProps) {
  const positions = useRef<Positions>(new Map());
  const report = useCallback((code: string, x: number, z: number) => {
    const entry = positions.current.get(code);
    if (entry) { entry.x = x; entry.z = z; } else positions.current.set(code, { x, z });
  }, []);
  const shadow = quality.shadowMap;
  const start = isoPosition([1.2, 9.9, 0], 66);
  // Resolusi render adaptif: turun otomatis bila perangkat tidak mencapai frame rate yang sehat.
  const [dprCap, setDprCap] = useState(quality.dpr[1]);
  useEffect(() => { setDprCap(quality.dpr[1]); }, [quality]);
  // Lepas memori grafis (tekstur, material) ketika tampilan 3D ditutup.
  useEffect(() => () => releaseGraphics(), []);
  // Penutupan Canvas oleh React memicu "context lost" pada kanvas lama; itu bukan kegagalan perangkat.
  const alive = useRef(true);
  useLayoutEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  return (
    <Canvas
      frameloop={paused ? 'never' : 'always'}
      dpr={[quality.dpr[0], Math.max(quality.dpr[0], dprCap)]}
      shadows={quality.shadows ? 'soft' : false}
      gl={{ antialias: quality.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: ISO.fov, near: 0.5, far: 320, position: start }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); if (alive.current) onContextLost(); });
      }}
      aria-label="Virtual AI Office 3D"
    >
      <PerformanceMonitor onChange={({ factor }) => setDprCap(quality.dpr[0] + (quality.dpr[1] - quality.dpr[0]) * factor)} />
      <color attach="background" args={[THEME.navyDeep]} />
      <fog attach="fog" args={[THEME.navyDeep, 100, 230]} />
      <ambientLight intensity={quality.id === 'lite' ? 1.0 : 0.95} />
      <hemisphereLight args={['#dbe7ff', '#0b1f45', quality.id === 'lite' ? 1.1 : 1.0]} />
      <directionalLight position={[22, 34, 26]} intensity={2.4} color="#fff4e0" castShadow={quality.shadows}
        shadow-mapSize={[shadow, shadow]} shadow-bias={-0.0004} shadow-normalBias={0.04}
        shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={32} shadow-camera-bottom={-8} shadow-camera-near={5} shadow-camera-far={120} />
      <directionalLight position={[-18, 14, 12]} intensity={0.8} color="#ffd9a0" />
      <directionalLight position={[0, 10, -30]} intensity={0.5} color="#8fb4ff" />
      {quality.id !== 'lite' && (
        <Environment resolution={128} frames={1} environmentIntensity={0.55}>
          <Lightformer form="rect" intensity={2.2} color="#fff1d6" position={[0, 12, 8]} scale={[26, 8, 1]} rotation-x={-Math.PI / 3} />
          <Lightformer form="rect" intensity={1.4} color="#b8d4ff" position={[-14, 6, 0]} scale={[10, 12, 1]} rotation-y={Math.PI / 2} />
          <Lightformer form="ring" intensity={1.6} color="#f1d98f" position={[12, 8, -10]} scale={8} />
        </Environment>
      )}
      <Building quality={quality} reduced={reduced} focus={focus} focusedFloor={focusedFloorOf(focus)} staff={staff}
        onPickFloor={onPickFloor} onPickRoom={onPickRoom} onPickStaff={onPickStaff} report={report} />
      <CameraRig focus={focus} positions={positions} reduced={reduced} />
    </Canvas>
  );
}