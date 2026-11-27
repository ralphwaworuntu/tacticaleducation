import { useCallback, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import type { PerspectiveCamera } from 'three';
import { Building, type Focus } from './Building';
import {
  ISO, THEME, floorBase, isoPosition, roomsOf, stationOf, type QualityProfile, type RoomDef,
} from './officeConfig';
import type { StaffSnapshot } from '../director/api';

type Positions = Map<string, { x: number; z: number }>;

export function focusedFloorOf(focus: Focus): number | null {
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

function CameraRig({ focus, positions, reduced }: { focus: Focus; positions: Positions; reduced: boolean }) {
  const controls = useRef<CameraControls>(null);
  const { size, camera } = useThree();
  const first = useRef(true);
  const aspect = size.width / Math.max(size.height, 1);
  const portrait = aspect < 1;
  const fov = portrait ? 38 : ISO.fov;

  useEffect(() => {
    const cam = camera as PerspectiveCamera;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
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
        target = [1.2, 7.4, 0]; distance = fitDistance(23, 23, fov, aspect) * 1.02; break;
      case 'floor':
        target = [1.2, floorBase(focus.floor) + 1.3, -0.3]; distance = fitDistance(18.5, 9.6, fov, aspect); elevation = 0.62; break;
      case 'room': {
        const room = roomsOf(focus.floor).find(item => item.id === focus.roomId);
        const cx = room ? (room.x0 + room.x1) / 2 : 0;
        const width = room ? room.x1 - room.x0 : 6;
        target = [cx, floorBase(focus.floor) + 1.1, -1.0]; distance = fitDistance(width + 2.5, 5.2, fov, aspect); elevation = 0.5; break;
      }
      case 'staff': {
        const station = stationOf(focus.code);
        const at = positions.get(focus.code);
        const x = at?.x ?? station?.desk[0] ?? 0;
        const z = at?.z ?? (station ? station.desk[1] - 0.55 : 0);
        target = [x, floorBase(station?.floor ?? 1) + 0.95, z]; distance = portrait ? 6.8 : 5.4; elevation = 0.32; azimuth = 0.55; break;
      }
    }
    const [px, py, pz] = isoPosition(target, distance, azimuth, elevation);
    void c.setLookAt(px, py, pz, target[0], target[1], target[2], !first.current && !reduced);
    // Di layar potret, panel bawah menutup sebagian bawah kanvas: geser bidikan agar gedung tetap di bagian atas.
    void c.setFocalOffset(0, portrait ? distance * 0.16 : 0, 0, !first.current && !reduced);
    first.current = false;
  }, [focus, fov, aspect, portrait, positions, reduced]);

  // Kamera mengikuti personel yang sedang difokuskan saat ia berjalan.
  useFrame(() => {
    const c = controls.current;
    if (!c || focus.level !== 'staff') return;
    const at = positions.get(focus.code);
    const station = stationOf(focus.code);
    if (!at || !station) return;
    void c.moveTo(at.x, floorBase(station.floor) + 0.95, at.z, !reduced);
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
  const start = isoPosition([1.2, 7.4, 0], 60);

  return (
    <Canvas
      frameloop={paused ? 'never' : 'always'}
      dpr={quality.dpr}
      shadows={quality.shadows}
      gl={{ antialias: quality.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: ISO.fov, near: 0.5, far: 320, position: start }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); onContextLost(); });
      }}
      aria-label="Virtual AI Office 3D"
    >
      <color attach="background" args={[THEME.navyDeep]} />
      <fog attach="fog" args={[THEME.navyDeep, 90, 200]} />
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#dbe7ff', '#0b1f45', 1.1]} />
      <directionalLight position={[22, 34, 26]} intensity={2.6} castShadow={quality.shadows}
        shadow-mapSize={[shadow, shadow]} shadow-bias={-0.0005}
        shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={30} shadow-camera-bottom={-6} shadow-camera-near={5} shadow-camera-far={110} />
      <directionalLight position={[-18, 14, 12]} intensity={0.7} color="#ffe6a8" />
      <Building quality={quality} reduced={reduced} focus={focus} focusedFloor={focusedFloorOf(focus)} staff={staff}
        onPickFloor={onPickFloor} onPickRoom={onPickRoom} onPickStaff={onPickStaff} report={report} />
      <CameraRig focus={focus} positions={positions.current} reduced={reduced} />
    </Canvas>
  );
}

