import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { MathUtils, type Group } from 'three';
import {
  BUILDING, FLOOR_LEVELS, MEETING, PARTITION_END_Z, STATIONS, THEME, floorBase, roomsOf,
  type FloorLevel, type QualityProfile, type RoomDef,
} from './officeConfig';
import { Character, type Spots } from './Character';
import { DirectorOffice, MeetingTable, Plant, Workstation } from './Furniture';
import { G, mat } from './shared';
import { labelTexture } from './labels';
import type { StaffSnapshot } from '../director/api';

export type Focus =
  | { level: 'building' }
  | { level: 'floor'; floor: number }
  | { level: 'room'; floor: number; roomId: string }
  | { level: 'staff'; code: string };

export type Report = (code: string, x: number, z: number) => void;

const W = BUILDING.width;
const D = BUILDING.depth;
const H = BUILDING.floorHeight;
const S = BUILDING.slab;
const WALL = H - S;
const FLOOR_NAMES: Record<number, string> = {
  5: 'Executive Center', 4: 'Academic Center', 3: 'Tactical AI Creative Studio', 2: 'Finance & Technology Center', 1: 'Administration & Operational Center',
};

function tap(handler: () => void) {
  return (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    handler();
  };
}
const pointer = {
  onPointerOver: (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); document.body.style.cursor = 'pointer'; },
  onPointerOut: () => { document.body.style.cursor = ''; },
};

type FloorProps = {
  level: FloorLevel; quality: QualityProfile; reduced: boolean; shown: boolean; focus: Focus; focusedFloor: number | null;
  staff: Map<string, StaffSnapshot>; onPickFloor: (level: number) => void; onPickRoom: (room: RoomDef) => void;
  onPickStaff: (code: string) => void; report: Report;
};

function Floor({ level, quality, reduced, shown, focus, focusedFloor, staff, onPickFloor, onPickRoom, onPickStaff, report }: FloorProps) {
  const group = useRef<Group>(null);
  const scale = useRef(1);
  const [live, setLive] = useState(true);
  const rooms = roomsOf(level);
  const stations = useMemo(() => STATIONS.filter(station => station.floor === level), [level]);
  const plaque = labelTexture(`${level} · ${FLOOR_NAMES[level]?.toUpperCase() ?? ''}`, { width: 1024, height: 56, bg: '#0b1f45', fg: '#f1d98f', border: '#d4af37' });
  const here = focusedFloor === level;

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const target = shown ? 1 : 0;
    scale.current = reduced ? target : MathUtils.damp(scale.current, target, 7, Math.min(delta, 0.05));
    g.scale.y = Math.max(scale.current, 0.0001);
    g.visible = scale.current > 0.02;
    const nowLive = shown && scale.current > 0.5;
    if (nowLive !== live) setLive(nowLive);
  });

  const selectedCode = focus.level === 'staff' ? focus.code : undefined;

  return (
    <group ref={group} position={[0, floorBase(level), 0]}>
      <mesh geometry={G.box} material={mat(THEME.navy, { roughness: 0.45, metalness: 0.25 })} scale={[W + 0.4, S, D + 0.4]} position={[0, -S / 2, 0]}
        receiveShadow castShadow={quality.shadows} onClick={tap(() => onPickFloor(level))} {...pointer} />
      <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[W + 0.42, 0.04, 0.04]} position={[0, -0.02, (D + 0.4) / 2]} />
      <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[0.04, 0.04, D + 0.4]} position={[(W + 0.4) / 2, -0.02, 0]} />
      <mesh position={[-W / 2 + 3.2, -S / 2, (D + 0.4) / 2 + 0.006]}>
        <planeGeometry args={[5.4, 0.25]} />
        <meshBasicMaterial map={plaque} toneMapped={false} />
      </mesh>

      {rooms.map(room => (
        <mesh key={room.id} geometry={G.box} material={mat(room.tint, { roughness: 0.4, metalness: 0.05 })} receiveShadow
          scale={[room.x1 - room.x0 - 0.02, 0.03, D]} position={[(room.x0 + room.x1) / 2, 0.015, 0]}
          onClick={tap(() => onPickRoom(room))} {...pointer} />
      ))}

      <mesh geometry={G.box} material={mat('#e9edf5', { roughness: 0.7 })} scale={[W, WALL, 0.2]} position={[0, WALL / 2, -D / 2 - 0.1]} receiveShadow />
      <mesh geometry={G.box} material={mat('#e9edf5', { roughness: 0.7 })} scale={[0.2, WALL, D]} position={[-W / 2 - 0.1, WALL / 2, 0]} receiveShadow />
      <mesh geometry={G.box} material={mat(THEME.navy)} scale={[W, 0.9, 0.04]} position={[0, 0.45, -D / 2 + 0.02]} />
      <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[W, 0.03, 0.05]} position={[0, 0.92, -D / 2 + 0.025]} />
      <mesh geometry={G.box} material={mat('#9cc4ff', { emissive: '#5b8fd6', emissiveIntensity: 0.25, roughness: 0.15 })} scale={[W - 1.2, 0.9, 0.03]} position={[0, 2.1, -D / 2 + 0.015]} />
      <mesh geometry={G.box} material={mat(THEME.navy)} scale={[0.04, 0.9, D]} position={[-W / 2 + 0.02, 0.45, 0]} />
      <mesh geometry={G.box} material={mat(THEME.navy)} scale={[0.2, WALL, 0.2]} position={[W / 2 + 0.1, WALL / 2, D / 2 + 0.1]} castShadow={quality.shadows} />
      <mesh geometry={G.box} material={mat(THEME.navy)} scale={[0.2, WALL, 0.2]} position={[-W / 2 - 0.1, WALL / 2, D / 2 + 0.1]} castShadow={quality.shadows} />

      {rooms.slice(0, -1).map(room => (
        <group key={`p-${room.id}`} position={[room.x1, 0, (-D / 2 + PARTITION_END_Z) / 2]}>
          <mesh geometry={G.box} material={mat('#bcd3f2', { transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.2 })} scale={[0.06, WALL * 0.92, PARTITION_END_Z + D / 2]} position={[0, WALL * 0.46, 0]} />
          <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[0.09, 0.05, PARTITION_END_Z + D / 2]} position={[0, WALL * 0.92, 0]} />
        </group>
      ))}

      {level === 5 && <DirectorOffice quality={quality} />}
      <MeetingTable quality={quality} showProps={quality.props} />
      {quality.props && (
        <>
          <Plant x={-W / 2 + 0.5} z={D / 2 - 0.6} />
          <Plant x={W / 2 - 0.7} z={D / 2 - 0.6} />
        </>
      )}

      {stations.map((station, index) => {
        const snapshot = staff.get(station.code);
        const status = snapshot?.status ?? 'Standby';
        const spots: Spots = {
          seat: [station.desk[0], station.desk[1] - 0.55],
          stand: [station.desk[0] + 1.1, station.desk[1] + 0.35],
          meet: MEETING.seats[index % MEETING.seats.length] as [number, number],
        };
        const selected = selectedCode === station.code;
        const chip = selected ? 'full' : quality.labels === 'all' ? (here ? 'full' : 'code') : here ? 'code' : 'none';
        return (
          <group key={station.code}>
            <Workstation deskX={station.desk[0]} deskZ={station.desk[1]} status={status} extra={station.extra} quality={quality} showProps={quality.props} />
            {snapshot && (
              <Character code={station.code} look={station.look} status={status} spots={spots} quality={quality}
                active={live} selected={selected} reduced={reduced} chip={live ? chip : 'none'}
                onSelect={() => onPickStaff(station.code)} report={(x, z) => report(station.code, x, z)} />
            )}
          </group>
        );
      })}

      {here && rooms.map(room => (
        <Html key={`l-${room.id}`} position={[(room.x0 + room.x1) / 2, WALL - 0.35, -D / 2 + 0.25]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded border border-[#d4af37]/60 bg-[#0b1f45]/80 px-2 py-0.5 text-[10px] font-medium text-[#f1d98f]">{room.name}</div>
        </Html>
      ))}

      {level === 5 && focusedFloor === null && (
        <group position={[0, WALL, 0]}>
          <mesh geometry={G.box} material={mat(THEME.navy, { roughness: 0.45, metalness: 0.25 })} scale={[W + 0.4, S, D + 0.4]} position={[0, S / 2, 0]} castShadow={quality.shadows} />
          <mesh geometry={G.box} material={mat(THEME.gold, { metalness: 0.7, roughness: 0.25 })} scale={[W + 0.42, 0.05, 0.05]} position={[0, S, (D + 0.4) / 2]} />
          <mesh position={[-1.5, S + 0.75, -D / 2 + 0.6]}>
            <planeGeometry args={[7.2, 0.9]} />
            <meshBasicMaterial map={labelTexture('TACTICAL AI OFFICE', { width: 1024, height: 128, bg: '#06101f', fg: '#f1d98f', border: '#d4af37' })} toneMapped={false} />
          </mesh>
          <mesh geometry={G.box} material={mat(THEME.silverDark, { metalness: 0.6 })} scale={[0.1, 0.45, 0.1]} position={[-4.6, S + 0.25, -D / 2 + 0.55]} />
          <mesh geometry={G.box} material={mat(THEME.silverDark, { metalness: 0.6 })} scale={[0.1, 0.45, 0.1]} position={[1.6, S + 0.25, -D / 2 + 0.55]} />
        </group>
      )}
    </group>
  );
}

function Lift({ focusedFloor, reduced }: { focusedFloor: number | null; reduced: boolean }) {
  const car = useRef<Group>(null);
  const y = useRef(floorBase(5));
  useFrame((_, delta) => {
    const target = floorBase(focusedFloor ?? 5);
    y.current = reduced ? target : MathUtils.damp(y.current, target, 3, Math.min(delta, 0.05));
    if (car.current) car.current.position.y = y.current;
  });
  const x = W / 2 + 0.9;
  return (
    <group position={[x, 0, -D / 2 + 0.7]}>
      <mesh geometry={G.box} material={mat('#9cc4ff', { transparent: true, opacity: 0.18, roughness: 0.1 })} scale={[1.2, H * 5, 1.2]} position={[0, (H * 5) / 2 - S, 0]} />
      {[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([dx, dz]) => (
        <mesh key={`${dx}${dz}`} geometry={G.box} material={mat(THEME.navy, { metalness: 0.4 })} scale={[0.08, H * 5, 0.08]} position={[dx as number, (H * 5) / 2 - S, dz as number]} />
      ))}
      <group ref={car}>
        <mesh geometry={G.box} material={mat(THEME.silver, { metalness: 0.6, roughness: 0.25 })} scale={[0.9, 1.9, 0.9]} position={[0, 1.0, 0]} />
        <mesh geometry={G.box} material={mat(THEME.gold, { emissive: THEME.gold, emissiveIntensity: 0.6 })} scale={[0.92, 0.06, 0.92]} position={[0, 2.0, 0]} />
      </group>
    </group>
  );
}

type BuildingProps = {
  quality: QualityProfile; reduced: boolean; focus: Focus; focusedFloor: number | null; staff: Map<string, StaffSnapshot>;
  onPickFloor: (level: number) => void; onPickRoom: (room: RoomDef) => void; onPickStaff: (code: string) => void; report: Report;
};

export function Building({ quality, reduced, focus, focusedFloor, staff, onPickFloor, onPickRoom, onPickStaff, report }: BuildingProps) {
  return (
    <group>
      <mesh geometry={G.cylinder} material={mat('#091733', { roughness: 0.8 })} scale={[34, 0.5, 34]} position={[0.5, -S - 0.28, 0]} receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, -S - 0.02, 0]}>
        <ringGeometry args={[16.4, 16.7, 72]} />
        <meshBasicMaterial color={THEME.gold} />
      </mesh>
      <gridHelper args={[32, 32, '#1a3a7a', '#10264f']} position={[0.5, -S - 0.01, 0]} />
      {FLOOR_LEVELS.map(level => (
        <Floor key={level} level={level} quality={quality} reduced={reduced} focus={focus} focusedFloor={focusedFloor}
          shown={focusedFloor === null || level <= focusedFloor} staff={staff}
          onPickFloor={onPickFloor} onPickRoom={onPickRoom} onPickStaff={onPickStaff} report={report} />
      ))}
      <Lift focusedFloor={focusedFloor} reduced={reduced} />
    </group>
  );
}

