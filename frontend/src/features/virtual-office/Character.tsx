import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Color, MathUtils, MeshStandardMaterial, SphereGeometry, type Group, type Texture } from 'three';
import { CORRIDOR_Z, MEETING, THEME, type Appearance, type QualityProfile } from './officeConfig';
import { G, mat } from './shared';
import { labelTexture } from './labels';
import { FACE_CAP, expressionFor, faceTexture } from './faces';
import { lod } from './lod';
import { statusTexture, visualFor, type SpotKind } from './statusVisuals';

/**
 * Karakter manusia prosedural semi-realistik dengan rig bersama (pinggul, torso, kepala, dua lengan, dua kaki).
 * Titik penggantian aset: ganti isi komponen ini dengan model GLB berrig yang sama tanpa mengubah Station/Scene.
 */

const HIP_STAND = 0.96;
const HIP_SIT = 0.58;
const BODY_SCALE = 0.93;
const WALK_SPEED = 1.7;

const HAIR_CAP = new SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, 1.55);
const HAND = new SphereGeometry(1, 12, 10);
const FACE_GEO = new SphereGeometry(1, 28, 16, FACE_CAP.phiStart, FACE_CAP.phiLength, FACE_CAP.thetaStart, FACE_CAP.thetaLength);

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
      Object.assign(p, { aX: -0.45, aZ: 0.1, aE: -1.0, bX: -0.45, bZ: 0.1, bE: -1.0, headY: s(t * 0.5) * 0.25, torsoX: -0.12 + s(t * 1.3) * 0.012 }); break;
    case 'Menerima tugas':
      Object.assign(p, { aX: -0.45, aZ: 0.1, aE: -1.0, bX: -1.7 - s(t * 2) * 0.15, bZ: 0.3, bE: -0.7, headX: 0.12 + s(t * 3.2) * 0.12 }); break;
    case 'Menunggu antrean':
      Object.assign(p, { aX: -0.9, aZ: -0.5, aE: -1.5, bX: -0.9, bZ: -0.5, bE: -1.5, torsoX: -0.1, headY: s(t * 0.7) * 0.4 });
      if (seated) seatedLegs(p, t, 0.12); break;
    case 'Berkoordinasi':
      Object.assign(p, { aX: -1.2 + s(t * 2.2) * 0.3, aZ: 0.3, aE: -0.9 + s(t * 2.6) * 0.3, bX: -0.5, bZ: 0.1, bE: -1.1, headY: s(t * 0.9) * 0.5 }); break;
    case 'Sedang bekerja':
      Object.assign(p, { aX: -0.6 + s(t * 14) * 0.05, aZ: 0.1, aE: -0.95 + s(t * 17) * 0.08, bX: -0.6 + s(t * 14 + 2) * 0.05, bZ: 0.1, bE: -0.95 + s(t * 15) * 0.08, headX: 0.12 + s(t * 0.8) * 0.03, torsoX: 0.06 }); break;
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
function tinted(color: string, inactive: boolean, scale = 1) {
  const c = new Color(color);
  if (scale !== 1) c.multiplyScalar(scale);
  return inactive ? c.lerp(GREY, 0.72) : c;
}

type Props = {
  code: string; look: Appearance; status: string; spots: Spots; quality: QualityProfile;
  active: boolean; selected: boolean; reduced: boolean; chip: 'none' | 'code' | 'full'; onSelect: () => void; report?: (x: number, z: number) => void;
};

/** Memasang tekstur wajah pada material three.js milik karakter (objek GPU, bukan state React). */
function setFaceMap(material: MeshStandardMaterial, map: Texture) {
  material.map = map;
  material.needsUpdate = true;
}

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
  const fine = useRef<Group>(null);
  const lids = useRef<Group>(null);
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

  const mats = useMemo(() => {
    const suit = look.outfit === 'suit' || look.outfit === 'blazer';
    const make = (color: Color, roughness: number, metalness = 0.05) => new MeshStandardMaterial({ color, roughness, metalness });
    return {
      skin: make(tinted(look.skin, inactive), 0.58),
      hair: make(tinted(look.hair, inactive), 0.55, 0.12),
      jacket: make(tinted(look.jacket, inactive), 0.62, 0.06),
      lapel: make(tinted(look.jacket, inactive, 1.35), 0.5, 0.1),
      pants: make(tinted(look.jacket, inactive, suit ? 0.8 : 0.6), 0.7),
      shirt: make(tinted(look.shirt, inactive), 0.7),
      accent: make(tinted(look.accent, inactive), 0.35, 0.55),
      shoe: make(tinted('#0d0f14', inactive), 0.35, 0.2),
      face: new MeshStandardMaterial({ transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: inactive ? '#8b95a7' : '#ffffff' }),
    };
  }, [look, inactive]);
  useEffect(() => () => { Object.values(mats).forEach(material => material.dispose()); }, [mats]);

  const expression = expressionFor(status);
  useEffect(() => { setFaceMap(mats.face, faceTexture(code, look, expression)); }, [mats, code, look, expression]);
  const badge = useMemo(() => labelTexture(code, { width: 192, height: 96, bg: '#f5f7fa', fg: '#0b1f45', border: '#d4af37' }), [code]);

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
    if (icon.current) icon.current.position.y = 2.06 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 2 + phase) * 0.04);
    // Detail halus (wajah, kedip, lencana) hanya saat kamera dekat.
    if (fine.current && fine.current.visible !== lod.near) fine.current.visible = lod.near;
    if (lids.current && lod.near) {
      const cycle = (state.clock.elapsedTime * 0.37 + phase) % 1;
      lids.current.scale.y = !reduced && !inactive && cycle < 0.035 ? 1 : 0.001;
      if (inactive) lids.current.scale.y = 1;
    }
  });

  const cast = quality.shadows;
  const low = quality.id === 'lite';
  const sphere = low ? G.sphereLow : G.sphere;
  const b = look.build;
  const female = look.gender === 'f';
  const doc = status === 'Menunggu persetujuan' || status === 'Melakukan pemeriksaan' || status === 'Melakukan revisi';
  const lens = status === 'Melakukan pemeriksaan';
  const style = look.hairStyle;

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
      <group scale={BODY_SCALE * look.height}>
        <group ref={hips} position={[0, HIP_STAND, 0]}>
          <mesh geometry={sphere} material={mats.pants} scale={[0.2 * b, 0.12, 0.13]} position={[0, 0.0, 0]} castShadow={cast} />
          <mesh geometry={G.box} material={mats.jacket} scale={[0.36 * b, 0.13, 0.25]} position={[0, 0.07, 0]} castShadow={cast} />
          <group ref={torso}>
            <mesh geometry={G.taper} material={mats.jacket} scale={[(female ? 0.37 : 0.42) * b, 0.6, female ? 0.23 : 0.26]} position={[0, 0.32, 0]} castShadow={cast} />
            <mesh geometry={sphere} material={mats.jacket} scale={[0.07, 0.07, 0.07]} position={[0.215 * b, 0.56, 0]} />
            <mesh geometry={sphere} material={mats.jacket} scale={[0.07, 0.07, 0.07]} position={[-0.215 * b, 0.56, 0]} />
            {/* Kemeja, lapel, dasi atau scarf */}
            <mesh geometry={G.box} material={mats.shirt} scale={[female ? 0.13 : 0.1, 0.22, 0.006]} position={[0, 0.5, 0.128]} />
            <mesh geometry={G.box} material={mats.lapel} scale={[0.065, 0.26, 0.012]} position={[0.075, 0.45, 0.128]} rotation={[0, 0, -0.3]} />
            <mesh geometry={G.box} material={mats.lapel} scale={[0.065, 0.26, 0.012]} position={[-0.075, 0.45, 0.128]} rotation={[0, 0, 0.3]} />
            {look.outfit === 'suit' && (
              <>
                <mesh geometry={G.box} material={mats.accent} scale={[0.034, 0.27, 0.008]} position={[0, 0.4, 0.135]} />
                <mesh geometry={G.box} material={mats.accent} scale={[0.044, 0.04, 0.012]} position={[0, 0.53, 0.134]} />
              </>
            )}
            {look.outfit === 'blazer' && <mesh geometry={G.torus} material={mats.accent} scale={[0.17, 0.15, 0.7]} position={[0, 0.55, 0.075]} rotation={[0.5, 0, 0]} />}
            <mesh geometry={sphere} material={mats.accent} scale={0.011} position={[-0.1, 0.48, 0.14]} />
            {[0.3, 0.19].map(y => <mesh key={y} geometry={sphere} material={mats.accent} scale={0.009} position={[0, y, 0.133]} />)}
            <mesh geometry={G.cylinder} material={mats.skin} scale={[0.07, 0.1, 0.07]} position={[0, 0.66, 0]} />
            <mesh geometry={G.cylinder} material={mats.shirt} scale={[0.092, 0.035, 0.092]} position={[0, 0.625, 0]} />

            <group ref={fine}>
              <mesh geometry={G.box} material={mats.accent} scale={[0.016, 0.24, 0.006]} position={[0.035, 0.46, 0.132]} rotation={[0, 0, 0.12]} />
              <mesh position={[0.07, 0.31, 0.135]}><planeGeometry args={[0.1, 0.05]} /><meshBasicMaterial map={badge} toneMapped={false} /></mesh>
            </group>

            <group ref={head} position={[0, 0.7, 0]}>
              <mesh geometry={sphere} material={mats.skin} scale={[0.092, 0.12, 0.1]} position={[0, 0.14, 0]} castShadow={cast} />
              <mesh geometry={sphere} material={mats.skin} scale={[0.08, 0.06, 0.08]} position={[0, 0.045, 0.01]} />
              <mesh geometry={sphere} material={mats.skin} scale={[0.017, 0.032, 0.013]} position={[0.092, 0.14, 0]} />
              <mesh geometry={sphere} material={mats.skin} scale={[0.017, 0.032, 0.013]} position={[-0.092, 0.14, 0]} />
              {!low && (
                <mesh geometry={FACE_GEO} material={mats.face} position={[0, 0.14, 0]} scale={[0.0925, 0.1207, 0.1005]} />
              )}
              <group ref={lids}>
                {[-1, 1].map(sx => <mesh key={sx} geometry={G.sphereLow} material={mats.skin} scale={[0.02, 0.0125, 0.006]} position={[sx * 0.035, 0.1425, 0.0925]} />)}
              </group>
              {/* Rambut */}
              <mesh geometry={HAIR_CAP} material={mats.hair} scale={[0.099, 0.112, 0.108]} position={[0, 0.14, -0.012]} rotation={[-0.38, 0, 0]} castShadow={cast} />
              {(style === 'short' || style === 'side') && (
                <>
                  <mesh geometry={G.box} material={mats.hair} scale={[0.014, 0.05, 0.03]} position={[0.092, 0.145, 0.015]} />
                  <mesh geometry={G.box} material={mats.hair} scale={[0.014, 0.05, 0.03]} position={[-0.092, 0.145, 0.015]} />
                </>
              )}
              {style === 'side' && <mesh geometry={sphere} material={mats.hair} scale={[0.075, 0.03, 0.05]} position={[0.025, 0.248, 0.062]} rotation={[0.3, 0, -0.25]} />}
              {style === 'long' && (
                <>
                  <mesh geometry={sphere} material={mats.hair} scale={[0.106, 0.2, 0.07]} position={[0, 0.03, -0.07]} />
                  <mesh geometry={sphere} material={mats.hair} scale={[0.024, 0.11, 0.045]} position={[0.1, 0.1, -0.005]} />
                  <mesh geometry={sphere} material={mats.hair} scale={[0.024, 0.11, 0.045]} position={[-0.1, 0.1, -0.005]} />
                </>
              )}
              {style === 'bob' && (
                <>
                  <mesh geometry={sphere} material={mats.hair} scale={[0.108, 0.105, 0.085]} position={[0, 0.095, -0.045]} />
                  <mesh geometry={sphere} material={mats.hair} scale={[0.03, 0.08, 0.06]} position={[0.098, 0.1, 0]} />
                  <mesh geometry={sphere} material={mats.hair} scale={[0.03, 0.08, 0.06]} position={[-0.098, 0.1, 0]} />
                </>
              )}
              {style === 'bun' && (
                <>
                  <mesh geometry={sphere} material={mats.hair} scale={0.05} position={[0, 0.27, -0.082]} />
                  <mesh geometry={sphere} material={mats.hair} scale={[0.02, 0.07, 0.04]} position={[0.095, 0.115, 0]} />
                  <mesh geometry={sphere} material={mats.hair} scale={[0.02, 0.07, 0.04]} position={[-0.095, 0.115, 0]} />
                </>
              )}
              {style === 'ponytail' && (
                <>
                  <mesh geometry={G.capsuleLow} material={mats.hair} scale={[0.05, 0.2, 0.05]} position={[0, 0.09, -0.15]} rotation={[0.55, 0, 0]} />
                  <mesh geometry={sphere} material={mats.accent} scale={0.02} position={[0, 0.2, -0.105]} />
                </>
              )}
              {look.headset && (
                <>
                  <mesh geometry={G.torus} material={mats.accent} scale={[0.2, 0.235, 0.5]} position={[0, 0.14, 0]} />
                  <mesh geometry={sphere} material={mats.pants} scale={[0.026, 0.04, 0.04]} position={[0.105, 0.14, 0]} />
                  <mesh geometry={sphere} material={mats.pants} scale={[0.026, 0.04, 0.04]} position={[-0.105, 0.14, 0]} />
                  <mesh geometry={G.box} material={mats.pants} scale={[0.01, 0.01, 0.1]} position={[0.09, 0.08, 0.06]} rotation={[0, -0.5, 0]} />
                </>
              )}
            </group>

            <group ref={armA} position={[0.225 * b, 0.55, 0]}>
              <mesh geometry={G.taper} material={mats.jacket} scale={[0.1, 0.29, 0.1]} position={[0, -0.145, 0]} castShadow={cast} />
              <group ref={elbowA} position={[0, -0.29, 0]}>
                <mesh geometry={sphere} material={mats.jacket} scale={0.046} />
                <mesh geometry={G.taper} material={mats.jacket} scale={[0.088, 0.27, 0.088]} position={[0, -0.135, 0]} />
                <mesh geometry={G.cylinder} material={mats.shirt} scale={[0.068, 0.025, 0.068]} position={[0, -0.262, 0]} />
                <mesh geometry={HAND} material={mats.skin} scale={[0.042, 0.062, 0.03]} position={[0, -0.315, 0.004]} />
                {doc && <mesh geometry={G.box} material={mat('#f8fafc')} scale={[0.22, 0.3, 0.012]} position={[0.02, -0.34, 0.1]} rotation={[-0.2, 0, 0]} />}
              </group>
            </group>
            <group ref={armB} position={[-0.225 * b, 0.55, 0]}>
              <mesh geometry={G.taper} material={mats.jacket} scale={[0.1, 0.29, 0.1]} position={[0, -0.145, 0]} castShadow={cast} />
              <group ref={elbowB} position={[0, -0.29, 0]}>
                <mesh geometry={sphere} material={mats.jacket} scale={0.046} />
                <mesh geometry={G.taper} material={mats.jacket} scale={[0.088, 0.27, 0.088]} position={[0, -0.135, 0]} />
                <mesh geometry={G.cylinder} material={mats.shirt} scale={[0.068, 0.025, 0.068]} position={[0, -0.262, 0]} />
                <mesh geometry={HAND} material={mats.skin} scale={[0.042, 0.062, 0.03]} position={[0, -0.315, 0.004]} />
                {lens && (
                  <group position={[0, -0.36, 0.1]}>
                    <mesh geometry={G.torus} material={mat(THEME.goldLight, { metalness: 0.7 })} scale={[0.36, 0.36, 1]} />
                    <mesh geometry={G.cylinder} material={mat(THEME.goldLight)} scale={[0.02, 0.2, 0.02]} position={[0, -0.26, 0]} />
                  </group>
                )}
              </group>
            </group>
          </group>

          <group ref={legA} position={[0.095 * b, -0.02, 0]}>
            <mesh geometry={G.taper} material={mats.pants} scale={[0.175, 0.46, 0.175]} position={[0, -0.225, 0]} castShadow={cast} />
            <group ref={kneeA} position={[0, -0.45, 0]}>
              <mesh geometry={sphere} material={mats.pants} scale={0.068} />
              <mesh geometry={G.taper} material={mats.pants} scale={[0.13, 0.43, 0.13]} position={[0, -0.215, 0]} />
              <mesh geometry={G.box} material={mats.shoe} scale={[0.1, 0.07, 0.26]} position={[0, -0.455, 0.06]} />
            </group>
          </group>
          <group ref={legB} position={[-0.095 * b, -0.02, 0]}>
            <mesh geometry={G.taper} material={mats.pants} scale={[0.175, 0.46, 0.175]} position={[0, -0.225, 0]} castShadow={cast} />
            <group ref={kneeB} position={[0, -0.45, 0]}>
              <mesh geometry={sphere} material={mats.pants} scale={0.068} />
              <mesh geometry={G.taper} material={mats.pants} scale={[0.13, 0.43, 0.13]} position={[0, -0.215, 0]} />
              <mesh geometry={G.box} material={mats.shoe} scale={[0.1, 0.07, 0.26]} position={[0, -0.455, 0.06]} />
            </group>
          </group>
        </group>
      </group>

      <group ref={icon} position={[0, 2.06, 0]}>
        <sprite scale={[0.46, 0.46, 1]}>
          <spriteMaterial map={statusTexture(status)} transparent depthWrite={false} />
        </sprite>
      </group>
      {chip !== 'none' && (
        <Html position={[0, 2.42, 0]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-md border border-[#d4af37]/70 bg-[#06101f]/[0.85] px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-white shadow">
            <span className="text-[#f1d98f]">{code}</span>
            {chip === 'full' && <span className="ml-1" style={{ color: visual.color }}>{status}</span>}
          </div>
        </Html>
      )}
    </group>
  );
}

function wrapAngle(a: number) { return MathUtils.euclideanModulo(a + Math.PI, Math.PI * 2) - Math.PI; }
