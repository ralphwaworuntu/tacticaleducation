import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { MathUtils, type Group } from 'three';
import {
  BUILDING, FLOOR_LEVELS, MEETING, PARTITION_END_Z, STATIONS, THEME, floorBase, roomsOf,
  type FloorLevel, type QualityProfile, type RoomDef,
} from './officeConfig';
import { Character, type Spots } from './Character';
import { B, Cyl, Near, P, Plant, Workstation } from './Furniture';
import { Interior, ROOM_FLOOR } from './Interiors';
import { G, mat } from './shared';
import { labelTexture } from './labels';
import { floorMaterial, skyWindowMaterial, wallMaterial, brandTexture, useLogoTexture, LOGO_ASPECT } from './textures';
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

/** Dinding belakang, dinding samping berjendela, kolom aluminium dan pagar kaca. */
function Shell({ level, quality }: { level: FloorLevel; quality: QualityProfile }) {
  const rooms = roomsOf(level);
  const mullions = [-3, -1.5, 0, 1.5, 3];
  return (
    <group>
      <mesh geometry={G.box} material={wallMaterial('light')} scale={[W + 0.4, WALL, 0.2]} position={[0, WALL / 2, -D / 2 - 0.1]} receiveShadow />
      <mesh geometry={G.box} material={wallMaterial('light')} scale={[0.2, WALL, D]} position={[-W / 2 - 0.1, WALL / 2, 0]} receiveShadow />
      {/* Wainscot navy dan list emas */}
      <B p={[0, 0.45, -D / 2 + 0.02]} s={[W, 0.9, 0.04]} m={P.navy} cast={false} />
      <B p={[0, 0.92, -D / 2 + 0.03]} s={[W, 0.03, 0.05]} m={P.gold} cast={false} />
      <B p={[0, WALL - 0.04, -D / 2 + 0.04]} s={[W, 0.08, 0.08]} m={P.gold} cast={false} />
      <B p={[-W / 2 + 0.02, 0.45, 0]} s={[0.04, 0.9, D]} m={P.navy} cast={false} />
      {/* Jendela sisi kiri dengan kaca pemandangan kota */}
      <mesh geometry={G.box} material={skyWindowMaterial()} scale={[0.04, 1.75, D - 0.4]} position={[-W / 2 + 0.01, 1.85, 0]} />
      {mullions.map(z => <B key={z} p={[-W / 2 + 0.03, 1.85, z]} s={[0.08, 1.8, 0.07]} m={P.alu} cast={false} />)}
      <B p={[-W / 2 + 0.03, 0.97, 0]} s={[0.1, 0.06, D - 0.3]} m={P.silver} cast={false} />
      <B p={[-W / 2 + 0.03, 2.75, 0]} s={[0.1, 0.06, D - 0.3]} m={P.silver} cast={false} />
      {/* Pilaster perak pada batas ruangan */}
      {rooms.slice(0, -1).map(room => (
        <group key={`pil-${room.id}`}>
          <B p={[room.x1, WALL / 2, -D / 2 + 0.07]} s={[0.16, WALL, 0.12]} m={P.alu} cast={false} />
          <B p={[room.x1, WALL - 0.12, -D / 2 + 0.07]} s={[0.2, 0.05, 0.14]} m={P.gold} cast={false} />
        </group>
      ))}
      {/* Kolom aluminium */}
      {[[W / 2 + 0.1, D / 2 + 0.1], [-W / 2 - 0.1, D / 2 + 0.1], [W / 2 + 0.1, -D / 2 - 0.1]].map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x as number, 0, z as number]}>
          <B p={[0, WALL / 2, 0]} s={[0.24, WALL, 0.24]} m={P.alu} />
          <B p={[0, 0.5, 0]} s={[0.27, 0.06, 0.27]} m={P.gold} cast={false} />
          <B p={[0, WALL - 0.25, 0]} s={[0.27, 0.06, 0.27]} m={P.gold} cast={false} />
        </group>
      ))}
      {/* Pagar kaca depan dan kanan */}
      <B p={[0, 0.5, D / 2 + 0.2]} s={[W, 0.95, 0.03]} m={P.glass} cast={false} />
      <B p={[0, 1.0, D / 2 + 0.2]} s={[W, 0.05, 0.06]} m={P.silver} cast={false} />
      <B p={[0, 1.04, D / 2 + 0.2]} s={[W, 0.012, 0.07]} m={P.gold} cast={false} />
      <B p={[W / 2 + 0.2, 0.5, 0]} s={[0.03, 0.95, D + 0.4]} m={P.glass} cast={false} />
      <B p={[W / 2 + 0.2, 1.0, 0]} s={[0.06, 0.05, D + 0.4]} m={P.silver} cast={false} />
      {quality.props && [-4, 0, 4].map(x => <B key={x} p={[x, 0.5, D / 2 + 0.2]} s={[0.05, 1.0, 0.05]} m={P.alu} cast={false} />)}
    </group>
  );
}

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
      {/* Pelat lantai dengan lis perak dan emas */}
      <mesh geometry={G.box} material={mat(THEME.navy, { roughness: 0.4, metalness: 0.3 })} scale={[W + 0.5, S, D + 0.5]} position={[0, -S / 2, 0]}
        receiveShadow onClick={tap(() => onPickFloor(level))} {...pointer} />
      <B p={[0, -S / 2, (D + 0.5) / 2 + 0.012]} s={[W + 0.5, S * 0.62, 0.03]} m={P.silver} cast={false} />
      <B p={[(W + 0.5) / 2 + 0.012, -S / 2, 0]} s={[0.03, S * 0.62, D + 0.5]} m={P.silver} cast={false} />
      <B p={[0, -0.01, (D + 0.5) / 2 + 0.03]} s={[W + 0.52, 0.035, 0.035]} m={P.gold} cast={false} />
      <B p={[(W + 0.5) / 2 + 0.03, -0.01, 0]} s={[0.035, 0.035, D + 0.52]} m={P.gold} cast={false} />
      <mesh position={[-W / 2 + 3.2, -S / 2, (D + 0.5) / 2 + 0.03]}>
        <planeGeometry args={[5.4, 0.2]} />
        <meshBasicMaterial map={plaque} toneMapped={false} />
      </mesh>

      {rooms.map(room => (
        <mesh key={room.id} geometry={G.box} material={floorMaterial(ROOM_FLOOR[room.id] ?? 'tile', room.x1 - room.x0, D)} receiveShadow
          scale={[room.x1 - room.x0 - 0.02, 0.03, D]} position={[(room.x0 + room.x1) / 2, 0.015, 0]}
          onClick={tap(() => onPickRoom(room))} {...pointer} />
      ))}

      <Shell level={level} quality={quality} />

      {/* Partisi kaca premium antar ruangan */}
      {rooms.slice(0, -1).map(room => (
        <group key={`p-${room.id}`} position={[room.x1, 0, (-D / 2 + PARTITION_END_Z) / 2]}>
          <mesh geometry={G.box} material={P.glass} scale={[0.05, WALL * 0.9, PARTITION_END_Z + D / 2]} position={[0, WALL * 0.45, 0]} />
          <mesh geometry={G.box} material={P.gold} scale={[0.09, 0.05, PARTITION_END_Z + D / 2]} position={[0, WALL * 0.9, 0]} />
          <mesh geometry={G.box} material={P.alu} scale={[0.09, 0.06, PARTITION_END_Z + D / 2]} position={[0, 0.03, 0]} />
          <mesh geometry={G.box} material={P.alu} scale={[0.07, WALL * 0.9, 0.07]} position={[0, WALL * 0.45, (PARTITION_END_Z + D / 2) / 2]} />
        </group>
      ))}

      <Interior level={level} quality={quality} />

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
            <Workstation deskX={station.desk[0]} deskZ={station.desk[1]} status={status} code={station.code} monitors={station.monitors}
              variant={station.variant} showProps={quality.props} />
            {snapshot && (
              <Character code={station.code} look={station.look} status={status} spots={spots} quality={quality}
                active={live} selected={selected} reduced={reduced} chip={live ? chip : 'none'}
                onSelect={() => onPickStaff(station.code)} report={(x, z) => report(station.code, x, z)} />
            )}
          </group>
        );
      })}

      {here && rooms.map(room => (
        <Html key={`l-${room.id}`} position={[(room.x0 + room.x1) / 2, WALL - 0.3, -D / 2 + 0.25]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded border border-[#d4af37]/60 bg-[#0b1f45]/80 px-2 py-0.5 text-[10px] font-medium text-[#f1d98f]">{room.name}</div>
        </Html>
      ))}

      {quality.id === 'high' && (
        <pointLight position={[0, WALL - 0.5, 0.4]} intensity={26} distance={20} decay={1.5} color="#fff0d2" />
      )}
    </group>
  );
}

/** Atap tipis: panel surya, unit AC dan antena. Disembunyikan saat lantai difokuskan agar lantai 5 tidak tertutup. */
function Roof({ quality }: { quality: QualityProfile }) {
  return (
    <group position={[0, WALL, 0]}>
      {/* Rangka atap terbuka: hanya balok belakang dan kiri serta tepi tipis, sehingga interior lantai 5 tetap terlihat. */}
      <B p={[0, S / 2 - 0.04, -D / 2 - 0.1]} s={[W + 0.5, S * 0.7, 0.9]} m={P.navy} />
      <B p={[-W / 2 - 0.1, S / 2 - 0.04, 0]} s={[0.9, S * 0.7, D + 0.5]} m={P.navy} />
      <B p={[0, S - 0.02, -D / 2 - 0.1]} s={[W + 0.5, 0.05, 0.9]} m={P.silver} cast={false} />
      <B p={[-W / 2 - 0.1, S - 0.02, 0]} s={[0.9, 0.05, D + 0.5]} m={P.silver} cast={false} />
      <B p={[0, S - 0.04, (D + 0.5) / 2]} s={[W + 0.5, 0.1, 0.1]} m={P.silver} />
      <B p={[(W + 0.5) / 2, S - 0.04, 0]} s={[0.1, 0.1, D + 0.5]} m={P.silver} />
      <B p={[0, S - 0.01, (D + 0.5) / 2]} s={[W + 0.52, 0.04, 0.12]} m={P.gold} cast={false} />
      <B p={[(W + 0.5) / 2, S - 0.01, 0]} s={[0.12, 0.04, D + 0.52]} m={P.gold} cast={false} />
      <B p={[W / 2 + 0.1, S / 2, D / 2 + 0.1]} s={[0.14, S, 0.14]} m={P.alu} />
      {quality.props && (
        <Near>
          {[-5.5, -3.5, -1.5, 0.5].map(x => <B key={x} p={[x, S + 0.12, -D / 2 - 0.1]} s={[1.6, 0.04, 0.7]} m={mat('#14306b', { metalness: 0.6, roughness: 0.25 })} r={[-0.35, 0, 0]} />)}
          <B p={[5.6, S + 0.2, -D / 2 - 0.1]} s={[1.4, 0.4, 0.7]} m={P.alu} />
          <Cyl p={[5.6, S + 0.44, -D / 2 - 0.1]} s={[0.6, 0.06, 0.6]} m={P.graphite} low />
        </Near>
      )}
    </group>
  );
}

/** Mahkota merek di puncak fasad: logo resmi, nama emas metalik dan tagline, dipasang pada struktur di belakang tepi atap. */
function Crown({ quality }: { quality: QualityProfile }) {
  const logo = useLogoTexture();
  const brand = brandTexture();
  const panelW = 9.2; const panelH = panelW / 4;
  const logoSize = 2.15; const lw = logoSize * 0.86; const lh = lw / LOGO_ASPECT;
  const panelY = 0.7 + panelH / 2 + 0.05;
  const logoY = 0.7 + panelH + 0.3 + logoSize * 0.5 + 0.05;
  const brandMat = useMemo(() => mat('#ffffff', { map: brand, emissiveMap: brand, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.25 }), [brand]);
  return (
    <group position={[0, WALL, -D / 2 - 0.45]}>
      {/* Tiang dan rangka penopang */}
      <B p={[-3.9, 0.5, 0]} s={[0.22, 1.0, 0.22]} m={P.alu} />
      <B p={[3.9, 0.5, 0]} s={[0.22, 1.0, 0.22]} m={P.alu} />
      <B p={[0, 0.72, 0]} s={[panelW, 0.1, 0.2]} m={P.silver} cast={false} />
      {/* Panel nama */}
      <B p={[0, panelY, -0.04]} s={[panelW + 0.3, panelH + 0.3, 0.12]} m={P.gold} />
      <B p={[0, panelY, 0.0]} s={[panelW + 0.12, panelH + 0.12, 0.12]} m={P.navyDeep} />
      <mesh position={[0, panelY, 0.065]} material={brandMat}><planeGeometry args={[panelW, panelH]} /></mesh>
      {/* Lampu LED emas dan putih */}
      <B p={[0, panelY + panelH / 2 + 0.2, 0.04]} s={[panelW + 0.2, 0.05, 0.05]} m={P.ledGold} cast={false} />
      <B p={[0, panelY - panelH / 2 - 0.2, 0.04]} s={[panelW + 0.2, 0.05, 0.05]} m={P.led} cast={false} />
      <B p={[-panelW / 2 - 0.2, panelY, 0.04]} s={[0.05, panelH + 0.3, 0.05]} m={P.ledGold} cast={false} />
      <B p={[panelW / 2 + 0.2, panelY, 0.04]} s={[0.05, panelH + 0.3, 0.05]} m={P.ledGold} cast={false} />
      {/* Plakat logo Tactical Edukasi */}
      <B p={[0, 0.7 + panelH + 0.25, -0.02]} s={[0.5, 0.35, 0.1]} m={P.alu} />
      <B p={[0, logoY, -0.04]} s={[logoSize + 0.28, logoSize + 0.28, 0.12]} m={P.gold} />
      <B p={[0, logoY, 0.0]} s={[logoSize + 0.1, logoSize + 0.1, 0.12]} m={P.navyDeep} />
      <B p={[0, logoY, 0.05]} s={[logoSize, logoSize, 0.04]} m={P.white} cast={false} />
      {logo && (
        <mesh position={[0, logoY, 0.078]}>
          <planeGeometry args={[lw, lh]} />
          <meshBasicMaterial map={logo} transparent toneMapped={false} alphaTest={0.02} />
        </mesh>
      )}
      <B p={[0, logoY + logoSize / 2 + 0.17, 0.04]} s={[logoSize + 0.3, 0.05, 0.05]} m={P.ledGold} cast={false} />
      <B p={[0, logoY - logoSize / 2 - 0.17, 0.04]} s={[logoSize + 0.3, 0.05, 0.05]} m={P.led} cast={false} />
      <B p={[-logoSize / 2 - 0.17, logoY, 0.04]} s={[0.05, logoSize + 0.3, 0.05]} m={P.led} cast={false} />
      <B p={[logoSize / 2 + 0.17, logoY, 0.04]} s={[0.05, logoSize + 0.3, 0.05]} m={P.led} cast={false} />
      {quality.id !== 'lite' && <pointLight position={[0, panelY, 2.4]} intensity={7} distance={9} decay={1.6} color="#ffe2a0" />}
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
      <mesh geometry={G.box} material={P.glass} scale={[1.2, H * 5, 1.2]} position={[0, (H * 5) / 2 - S, 0]} />
      {[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([dx, dz]) => (
        <mesh key={`${dx}${dz}`} geometry={G.box} material={P.alu} scale={[0.08, H * 5, 0.08]} position={[dx as number, (H * 5) / 2 - S, dz as number]} />
      ))}
      {FLOOR_LEVELS.map(level => (
        <group key={level} position={[-0.62, floorBase(level), 0]}>
          <B p={[0, 1.0, 0]} s={[0.04, 2.0, 0.96]} m={P.alu} cast={false} />
          <B p={[-0.03, 1.0, -0.24]} s={[0.02, 1.9, 0.44]} m={P.silver} cast={false} />
          <B p={[-0.03, 1.0, 0.24]} s={[0.02, 1.9, 0.44]} m={P.silver} cast={false} />
          <B p={[-0.04, 2.1, 0]} s={[0.04, 0.12, 0.5]} m={P.ledGold} cast={false} />
        </group>
      ))}
      {/* Jembatan penghubung lantai ke lift */}
      {FLOOR_LEVELS.map(level => <B key={`b${level}`} p={[-0.9, floorBase(level) - S / 2, 0]} s={[0.4, S, 1.1]} m={P.navy} cast={false} />)}
      <group ref={car}>
        <B p={[0, 1.0, 0]} s={[0.9, 1.9, 0.9]} m={P.silver} />
        <B p={[0, 2.0, 0]} s={[0.92, 0.06, 0.92]} m={P.ledGold} cast={false} />
        <B p={[-0.46, 1.0, 0]} s={[0.02, 1.7, 0.7]} m={P.gold} cast={false} />
      </group>
    </group>
  );
}

function Plaza() {
  return (
    <group>
      <mesh geometry={G.cylinder} material={mat('#091733', { roughness: 0.6, metalness: 0.2 })} scale={[36, 0.5, 36]} position={[0.5, -S - 0.28, 0]} receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, -S - 0.02, 0]}>
        <ringGeometry args={[17.0, 17.3, 96]} />
        <meshBasicMaterial color={THEME.gold} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, -S - 0.02, 0]}>
        <ringGeometry args={[14.2, 14.28, 96]} />
        <meshBasicMaterial color="#8aa6d8" transparent opacity={0.5} />
      </mesh>
      <gridHelper args={[34, 34, '#1a3a7a', '#10264f']} position={[0.5, -S - 0.01, 0]} />
      {/* Jalur masuk dan lampu taman */}
      <B p={[0, -S - 0.01, 6.6]} s={[5.0, 0.04, 3.4]} m={P.white} cast={false} recv />
      <B p={[0, -S + 0.0, 8.3]} s={[5.2, 0.05, 0.08]} m={P.gold} cast={false} />
      {[-9.6, 9.6].map(x => (
        <group key={x} position={[x, -S - 0.02, 7.2]}>
          <Cyl p={[0, 1.0, 0]} s={[0.07, 2.0, 0.07]} m={P.alu} low />
          <mesh geometry={G.sphereLow} position={[0, 2.05, 0]} scale={0.2} material={P.led} />
        </group>
      ))}
      <group position={[0, -S - 0.03, 0]}>
        <Plant x={-11} z={6} tall />
        <Plant x={11.5} z={6} tall />
        <Plant x={-5} z={8.5} />
        <Plant x={5} z={8.5} />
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
      <Plaza />
      {FLOOR_LEVELS.map(level => (
        <Floor key={level} level={level} quality={quality} reduced={reduced} focus={focus} focusedFloor={focusedFloor}
          shown={focusedFloor === null || level <= focusedFloor} staff={staff}
          onPickFloor={onPickFloor} onPickRoom={onPickRoom} onPickStaff={onPickStaff} report={report} />
      ))}
      {focusedFloor === null && <group position={[0, floorBase(5), 0]}><Roof quality={quality} /></group>}
      {focusedFloor === null && <group position={[0, floorBase(5), 0]}><Crown quality={quality} /></group>}
      <Lift focusedFloor={focusedFloor} reduced={reduced} />
    </group>
  );
}
