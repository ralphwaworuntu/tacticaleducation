import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Color, MathUtils, MeshStandardMaterial, type Group } from 'three';
import { CORRIDOR_Z, MEETING, THEME, type Appearance, type QualityProfile } from './officeConfig';
import { G, mat } from './shared';
import { statusTexture, visualFor, type SpotKind } from './statusVisuals';

/**
 * Karakter prosedural dengan rig bersama (pinggul, torso, kepala, dua lengan, dua kaki).
 * Titik penggantian aset: ganti isi komponen ini dengan model GLB berrig yang sama tanpa mengubah Station/Scene.
 */

const HIP_STAND = 0.93;
const HIP_SIT = 0.5;
const WALK_SPEED = 1.7;

type Pose = {
  hipY: number; torsoX: number; headX: number; headY: number; headZ: number;
  aX: number; aZ: number; aE: number; bX: number; bZ: number; bE: number;
  lT: number; lK: number; rT: number; rK: number;
};
const blank = (): Pose => ({ hipY: HIP_STAND, torsoX: 0, headX: 0, headY: 0, headZ: 0, aX: 0, aZ: 0.06, aE: -0.1, bX: 0, bZ: 0.06, bE: -0.1, lT: 0, lK: 0, rT: 0, rK: 0 });

const BLANK = blank();
function seatedLegs(p: Pose, t = 0, tap = 0) {
  p.hipY = HIP_SIT; p.lT = -1.5; p.rT = -1.5; p.lK = 1.5 + Math.sin(t * 6) * tap; p.rK = 1.5;
}

/** Pose target per status. Seluruhnya animasi tampilan; status asli datang dari backend. */
function statusPose(p: Pose, status: string, kind: SpotKind, t: number) {
  const seated = kind !== 'stand';
  if (seated) seatedLegs(p);
  const s = Math.sin;
  switch (status) {
    case 'Standby':
      Object.assign(p, { aX: -0.45, aZ: 0.1, aE: -1.0, bX: -0.45, bZ: 0.1, bE: -1.0, headY: s(t * 0.5) * 0.25, torsoX: s(t * 1.3) * 0.012 }); break;
    case 'Menerima tugas':
      Object.assign(p, { aX: -0.45, aZ: 0.1, aE: -1.0, bX: -1.7 - s(t * 2) * 0.15, bZ: 0.3, bE: -0.7, headX: 0.12 + s(t * 3.2) * 0.12 }); break;
    case 'Menunggu antrean':
      Object.assign(p, { aX: -0.9, aZ: -0.5, aE: -1.5, bX: -0.9, bZ: -0.5, bE: -1.5, torsoX: -0.1, headY: s(t * 0.7) * 0.4 });
      if (seated) seatedLegs(p, t, 0.12); break;
    case 'Berkoordinasi':
      Object.assign(p, { aX: -1.2 + s(t * 2.2) * 0.3, aZ: 0.3, aE: -0.9 + s(t * 2.6) * 0.3, bX: -0.5, bZ: 0.1, bE: -1.1, headY: s(t * 0.9) * 0.5 }); break;
    case 'Sedang bekerja':
      Object.assign(p, { aX: -0.6 + s(t * 14) * 0.07, aZ: 0.1, aE: -0.95 + s(t * 17) * 0.1, bX: -0.6 + s(t * 14 + 2) * 0.07, bZ: 0.1, bE: -0.95 + s(t * 15) * 0.1, headX: 0.1 + s(t * 0.8) * 0.03 }); break;
    case 'Melakukan analisis':
      Object.assign(p, { aX: -1.6, aZ: 0.1, aE: -2.3, bX: -0.6 + s(t * 6) * 0.05, bZ: 0.1, bE: -0.95, headZ: 0.14, headX: 0.1 + s(t * 0.9) * 0.05 }); break;
    case 'Melakukan rapat':
      Object.assign(p, { aX: -0.8 + s(t * 2.1) * 0.25, aZ: 0.25, aE: -1.1 + s(t * 2.4) * 0.25, bX: -0.5, bZ: 0.1, bE: -1.0, headY: s(t * 0.8) * 0.35 }); break;
    case 'Melakukan pemeriksaan':
      Object.assign(p, { aX: -0.7, aZ: 0.1, aE: -1.2, bX: -1.1 + s(t * 1.8) * 0.2, bZ: -0.3 + Math.cos(t * 1.8) * 0.25, bE: -0.9, headY: s(t * 1.8) * 0.3, headX: 0.12 }); break;
    case 'Melakukan revisi':
      Object.assign(p, { aX: -0.7, aZ: 0.1, aE: -1.2, bX: -0.7 + s(t * 9) * 0.05, bZ: 0, bE: -1.1 + s(t * 11) * 0.1, headX: 0.25 }); break;
    case 'Menunggu persetujuan':
      Object.assign(p, { aX: -1.0, aZ: 0.15, aE: -1.25, bX: -1.0, bZ: -0.1, bE: -1.25, headX: 0.08, torsoX: s(t * 0.9) * 0.02, headY: s(t * 0.5) * 0.2 }); break;
    case 'Selesai':
      Object.assign(p, { aX: -2.7, aZ: 0.35, aE: -0.2, bX: -2.7, bZ: 0.35, bE: -0.2, torsoX: -0.05, hipY: p.hipY + Math.abs(s(t * 3)) * 0.03, headX: -0.1 }); break;
    case 'Terkendala':
      Object.assign(p, { aX: -2.3, aZ: 0.3, aE: -1.9, bX: -2.3, bZ: 0.3, bE: -1.9, headX: 0.45, headZ: s(t * 20) * 0.04 }); break;
    case 'Anggaran terbatas':
      Object.assign(p, { aX: -0.45, aZ: 0.1, aE: -0.6, bX: -0.45, bZ: 0.1, bE: -0.6, torsoX: 0.1, headX: 0.2, headY: s(t * 0.4) * 0.15 }); break;
    case 'Nonaktif':
      Object.assign(p, { aX: -0.15, aZ: 0.08, aE: -0.2, bX: -0.15, bZ: 0.08, bE: -0.2, torsoX: 0.25, headX: 0.5 }); break;
    default:
      Object.assign(p, { aX: -0.45, aZ: 0.1, aE: -1.0, bX: -0.45, bZ: 0.1, bE: -1.0 });
  }
}

function walkPose(p: Pose, t: number) {
  const w = t * 8.5;
  Object.assign(p, {
    lT: Math.sin(w) * 0.65, lK: Math.max(0, -Math.sin(w)) * 0.9, rT: -Math.sin(w) * 0.65, rK: Math.max(0, Math.sin(w)) * 0.9,
    aX: -Math.sin(w) * 0.5, aE: -0.3, bX: Math.sin(w) * 0.5, bE: -0.3, hipY: HIP_STAND + Math.abs(Math.cos(w)) * 0.025, torsoX: 0.04,
  });
}

type Spot = [number, number];
export type Spots = { seat: Spot; stand: Spot; meet: Spot };
const finalRot: Record<SpotKind, number> = { seat: 0.35, stand: 0.85, meet: 0.15 };

function route(from: SpotKind, to: SpotKind, s: Spots): Spot[] {
  if (from === to) return [];
  const pts: Spot[] = [];
  if (from === 'seat') pts.push([s.stand[0], s.seat[1]], s.stand);
  if (from === 'meet') pts.push([s.meet[0], MEETING.walkZ], [MEETING.entryX, MEETING.walkZ], [MEETING.entryX, CORRIDOR_Z], [s.stand[0], CORRIDOR_Z], s.stand);
  if (to === 'seat') pts.push([s.stand[0], s.seat[1]], s.seat);
  if (to === 'meet') pts.push([s.stand[0], CORRIDOR_Z], [MEETING.entryX, CORRIDOR_Z], [MEETING.entryX, MEETING.walkZ], [s.meet[0], MEETING.walkZ], s.meet);
  return pts;
}

const GREY = new Color('#5b6577');
function tinted(color: string, inactive: boolean) {
  return inactive ? new Color(color).lerp(GREY, 0.72) : new Color(color);
}

type Props = {
  code: string; look: Appearance; status: string; spots: Spots; quality: QualityProfile;
  active: boolean; selected: boolean; reduced: boolean; chip: 'none' | 'code' | 'full'; onSelect: () => void; report?: (x: number, z: number) => void;
};

export function Character({ code, look, status, spots, quality, active, selected, reduced, chip, onSelect, report }: Props) {
  const visual = visualFor(status);
  const inactive = status === 'Nonaktif';
  const root = useRef<Group>(null);
  const hips = useRef<Group>(null);
  const torso = useRef<Group>(null);
  const head = useRef<Group>(null);
  const armA = useRef<Group>(null);
  const elbowA = useRef<Group>(null);
  const armB = useRef<Group>(null);
  const elbowB = useRef<Group>(null);
  const legA = useRef<Group>(null);
  const kneeA = useRef<Group>(null);
  const legB = useRef<Group>(null);
  const kneeB = useRef<Group>(null);
  const icon = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  const phase = useMemo(() => (code.charCodeAt(code.length - 1) % 7) * 0.9, [code]);

  const start = spots.seat;
  const motion = useRef({ x: start[0], z: start[1], rot: finalRot.seat, kind: 'seat' as SpotKind, path: [] as Spot[], moving: false });
  const pose = useRef(blank());
  const tmp = useRef(blank());

  const spotKind = visual.spot;
  useEffect(() => {
    const m = motion.current;
    if (reduced) {
      const to = spots[spotKind];
      m.x = to[0]; m.z = to[1]; m.rot = finalRot[spotKind]; m.path = []; m.kind = spotKind; m.moving = false;
      return;
    }
    m.path = route(m.kind, spotKind, spots);
    m.kind = spotKind;
  }, [spotKind, spots, reduced]);

  const colors = useMemo(() => ({
    skin: tinted(look.skin, inactive), hair: tinted(look.hair, inactive), jacket: tinted(look.jacket, inactive),
    pants: tinted('#141b2b', inactive), tie: tinted(look.accent, inactive), shirt: tinted('#f2f4f8', inactive),
  }), [look, inactive]);
  const mats = useMemo(() => ({
    skin: new MeshStandardMaterial({ color: colors.skin, roughness: 0.62 }),
    hair: new MeshStandardMaterial({ color: colors.hair, roughness: 0.8 }),
    jacket: new MeshStandardMaterial({ color: colors.jacket, roughness: 0.55, metalness: 0.08 }),
    pants: new MeshStandardMaterial({ color: colors.pants, roughness: 0.65 }),
    tie: new MeshStandardMaterial({ color: colors.tie, roughness: 0.4, metalness: 0.3 }),
    shirt: new MeshStandardMaterial({ color: colors.shirt, roughness: 0.7 }),
  }), [colors]);
  useEffect(() => () => { Object.values(mats).forEach(material => material.dispose()); }, [mats]);

  useFrame((state, delta) => {
    const group = root.current;
    if (!group || !active) return;
    const dt = Math.min(delta, 0.05);
    const t = reduced ? 0 : state.clock.elapsedTime + phase;
    const m = motion.current;

    m.moving = false;
    if (m.path.length > 0) {
      const target = m.path[0] as Spot;
      const dx = target[0] - m.x; const dz = target[1] - m.z;
      const dist = Math.hypot(dx, dz);
      const step = WALK_SPEED * dt;
      if (dist <= step) { m.x = target[0]; m.z = target[1]; m.path.shift(); } else { m.x += (dx / dist) * step; m.z += (dz / dist) * step; }
      if (dist > 0.01) m.rot += wrapAngle(Math.atan2(dx, dz) - m.rot) * (1 - Math.exp(-10 * dt));
      m.moving = m.path.length > 0 || dist > step;
    } else {
      m.rot += wrapAngle(finalRot[m.kind] - m.rot) * (1 - Math.exp(-6 * dt));
    }
    group.position.set(m.x, 0, m.z);
    group.rotation.y = m.rot;
    report?.(m.x, m.z);

    const target = tmp.current;
    Object.assign(target, BLANK);
    if (m.moving) walkPose(target, state.clock.elapsedTime + phase); else statusPose(target, status, m.kind, t);
    // Pada status animasi, kedip kecil pada kepala tidak diperlukan; seluruh sendi diredam agar transisi halus.
    const cur = pose.current;
    const k = 9;
    (Object.keys(target) as Array<keyof Pose>).forEach(key => { cur[key] = MathUtils.damp(cur[key], target[key], k, dt); });
    if (hips.current) hips.current.position.y = cur.hipY;
    if (torso.current) torso.current.rotation.x = cur.torsoX;
    if (head.current) head.current.rotation.set(cur.headX, cur.headY, cur.headZ);
    if (armA.current) armA.current.rotation.set(cur.aX, 0, cur.aZ);
    if (armB.current) armB.current.rotation.set(cur.bX, 0, -cur.bZ);
    if (elbowA.current) elbowA.current.rotation.x = cur.aE;
    if (elbowB.current) elbowB.current.rotation.x = cur.bE;
    if (legA.current) legA.current.rotation.x = cur.lT;
    if (legB.current) legB.current.rotation.x = cur.rT;
    if (kneeA.current) kneeA.current.rotation.x = cur.lK;
    if (kneeB.current) kneeB.current.rotation.x = cur.rK;
    if (icon.current) icon.current.position.y = 2.02 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 2 + phase) * 0.04);
  });

  const cast = quality.shadows;
  const low = quality.id === 'lite';
  const sphere = low ? G.sphereLow : G.sphere;
  const capsule = low ? G.capsuleLow : G.capsule;
  const b = look.build;
  const doc = status === 'Menunggu persetujuan' || status === 'Melakukan pemeriksaan' || status === 'Melakukan revisi';
  const lens = status === 'Melakukan pemeriksaan';

  const handle = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    onSelect();
  };

  return (
    <group ref={root} position={[start[0], 0, start[1]]} visible={active}
      onClick={handle}
      onPointerOver={(event) => { event.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}>
      {(selected || hover) && (
        <mesh geometry={G.torus} material={mat(THEME.gold, { emissive: THEME.gold, emissiveIntensity: 0.8 })} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} scale={[1.7, 1.7, 3]} />
      )}
      <group ref={hips} position={[0, HIP_STAND, 0]}>
        <mesh geometry={G.box} material={mats.pants} scale={[0.32 * b, 0.16, 0.2]} position={[0, 0.02, 0]} castShadow={cast} />
        <group ref={torso}>
          <mesh geometry={capsule} material={mats.jacket} scale={[0.34 * b, 0.28, 0.2 * b]} position={[0, 0.28, 0]} castShadow={cast} />
          <mesh geometry={G.box} material={mats.shirt} scale={[0.1, 0.2, 0.012]} position={[0, 0.4, 0.095 * b]} />
          <mesh geometry={G.box} material={mats.tie} scale={[0.036, 0.24, 0.012]} position={[0, 0.34, 0.1 * b]} />
          <group ref={head} position={[0, 0.58, 0]}>
            <mesh geometry={G.cylinder} material={mats.skin} scale={[0.07, 0.1, 0.07]} position={[0, 0.02, 0]} />
            <mesh geometry={sphere} material={mats.skin} scale={[0.105, 0.125, 0.115]} position={[0, 0.16, 0.005]} castShadow={cast} />
            <mesh geometry={G.sphereLow} material={mat('#0b0d12')} scale={0.013} position={[-0.04, 0.175, 0.108]} />
            <mesh geometry={G.sphereLow} material={mat('#0b0d12')} scale={0.013} position={[0.04, 0.175, 0.108]} />
            {look.hairStyle !== 'bald' && (
              <mesh geometry={sphere} material={mats.hair} scale={[0.112, 0.115, 0.122]} position={[0, 0.185, -0.016]} />
            )}
            {look.hairStyle === 'long' && (
              <mesh geometry={capsule} material={mats.hair} scale={[0.2, 0.17, 0.07]} position={[0, 0.04, -0.085]} />
            )}
            {look.hairStyle === 'bun' && (
              <mesh geometry={sphere} material={mats.hair} scale={0.05} position={[0, 0.3, -0.075]} />
            )}
          </group>
          <group ref={armA} position={[0.22 * b, 0.5, 0]}>
            <mesh geometry={G.sphereLow} material={mats.jacket} scale={0.065} />
            <mesh geometry={capsule} material={mats.jacket} scale={[0.09, 0.15, 0.09]} position={[0, -0.15, 0]} castShadow={cast} />
            <group ref={elbowA} position={[0, -0.3, 0]}>
              <mesh geometry={capsule} material={mats.jacket} scale={[0.08, 0.14, 0.08]} position={[0, -0.14, 0]} />
              <mesh geometry={sphereLow(low)} material={mats.skin} scale={0.045} position={[0, -0.3, 0]} />
              {doc && (
                <mesh geometry={G.box} material={mat('#f8fafc')} scale={[0.22, 0.3, 0.012]} position={[0.02, -0.34, 0.1]} rotation={[-0.2, 0, 0]} />
              )}
            </group>
          </group>
          <group ref={armB} position={[-0.22 * b, 0.5, 0]}>
            <mesh geometry={G.sphereLow} material={mats.jacket} scale={0.065} />
            <mesh geometry={capsule} material={mats.jacket} scale={[0.09, 0.15, 0.09]} position={[0, -0.15, 0]} castShadow={cast} />
            <group ref={elbowB} position={[0, -0.3, 0]}>
              <mesh geometry={capsule} material={mats.jacket} scale={[0.08, 0.14, 0.08]} position={[0, -0.14, 0]} />
              <mesh geometry={sphereLow(low)} material={mats.skin} scale={0.045} position={[0, -0.3, 0]} />
              {lens && (
                <group position={[0, -0.36, 0.1]}>
                  <mesh geometry={G.torus} material={mat(THEME.goldLight, { metalness: 0.7 })} scale={[0.36, 0.36, 1]} rotation={[0, 0, 0]} />
                  <mesh geometry={G.cylinder} material={mat(THEME.goldLight)} scale={[0.02, 0.2, 0.02]} position={[0, -0.26, 0]} />
                </group>
              )}
            </group>
          </group>
        </group>
        <group ref={legA} position={[0.1 * b, -0.02, 0]}>
          <mesh geometry={capsule} material={mats.pants} scale={[0.14, 0.235, 0.14]} position={[0, -0.235, 0]} castShadow={cast} />
          <group ref={kneeA} position={[0, -0.47, 0]}>
            <mesh geometry={capsule} material={mats.pants} scale={[0.11, 0.23, 0.11]} position={[0, -0.23, 0]} />
            <mesh geometry={G.box} material={mat('#0b0d12')} scale={[0.1, 0.06, 0.22]} position={[0, -0.47, 0.05]} />
          </group>
        </group>
        <group ref={legB} position={[-0.1 * b, -0.02, 0]}>
          <mesh geometry={capsule} material={mats.pants} scale={[0.14, 0.235, 0.14]} position={[0, -0.235, 0]} castShadow={cast} />
          <group ref={kneeB} position={[0, -0.47, 0]}>
            <mesh geometry={capsule} material={mats.pants} scale={[0.11, 0.23, 0.11]} position={[0, -0.23, 0]} />
            <mesh geometry={G.box} material={mat('#0b0d12')} scale={[0.1, 0.06, 0.22]} position={[0, -0.47, 0.05]} />
          </group>
        </group>
      </group>

      <group ref={icon} position={[0, 2.02, 0]}>
        <sprite scale={[0.46, 0.46, 1]}>
          <spriteMaterial map={statusTexture(status)} transparent depthWrite={false} />
        </sprite>
      </group>
      {chip !== 'none' && (
        <Html position={[0, 2.38, 0]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-md border border-[#d4af37]/70 bg-[#06101f]/85 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-white shadow">
            <span className="text-[#f1d98f]">{code}</span>
            {chip === 'full' && <span className="ml-1" style={{ color: visual.color }}>{status}</span>}
          </div>
        </Html>
      )}
    </group>
  );
}

function sphereLow(low: boolean) { return low ? G.sphereLow : G.sphere; }
function wrapAngle(a: number) { return MathUtils.euclideanModulo(a + Math.PI, Math.PI * 2) - Math.PI; }
