import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import { THEME } from './officeConfig';
import { G, canvasTexture, mat, tmat } from './shared';
import { labelTexture } from './labels';
import { lod } from './lod';
import { LOGO_ASPECT, dashTexture, neonTexture, useLogoTexture, type DashKind } from './textures';
import { visualFor } from './statusVisuals';

type V3 = [number, number, number];

/** Palet material bersama: navy, emas, perak/aluminium, kayu, kulit dan kaca. */
// eslint-disable-next-line react-refresh/only-export-components -- konstanta material bersama; hanya memengaruhi hot reload dev
export const P = {
  navy: mat(THEME.navy, { roughness: 0.4, metalness: 0.2 }),
  navyMid: mat(THEME.navyMid, { roughness: 0.5 }),
  navyDeep: mat('#071433', { roughness: 0.55 }),
  gold: mat(THEME.gold, { metalness: 0.9, roughness: 0.2 }),
  goldSoft: mat(THEME.goldLight, { metalness: 0.7, roughness: 0.3 }),
  silver: mat('#d3d9e3', { metalness: 0.9, roughness: 0.25 }),
  alu: mat('#a7b0bd', { metalness: 0.75, roughness: 0.38 }),
  graphite: mat('#1b222f', { metalness: 0.3, roughness: 0.5 }),
  black: mat('#0c1017', { metalness: 0.35, roughness: 0.4 }),
  white: mat('#f4f6fa', { roughness: 0.35 }),
  ivory: mat('#ece7dc', { roughness: 0.6 }),
  walnut: mat('#5a3826', { roughness: 0.42, metalness: 0.05 }),
  oak: mat('#b48a5f', { roughness: 0.5 }),
  leather: mat('#14264f', { roughness: 0.48, metalness: 0.08 }),
  leatherTan: mat('#7a4b2f', { roughness: 0.5 }),
  fabric: mat('#4d5870', { roughness: 0.95 }),
  fabricLight: mat('#c6ccd8', { roughness: 0.95 }),
  glass: mat('#b9d6f6', { transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.15, depthWrite: false }),
  glassTint: mat('#6f9bd6', { transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, depthWrite: false }),
  green: mat('#2f7a52', { roughness: 0.85 }),
  greenLight: mat('#4aa070', { roughness: 0.85 }),
  terracotta: mat('#c8cdd8', { roughness: 0.7 }),
  led: mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1.3 }),
  ledGold: mat(THEME.goldLight, { emissive: THEME.gold, emissiveIntensity: 1.5 }),
  ledCyan: mat('#22d3ee', { emissive: '#22d3ee', emissiveIntensity: 1.3 }),
};

type BoxProps = { p: V3; s: V3; m: MeshStandardMaterial; r?: V3; cast?: boolean; recv?: boolean; onClick?: () => void };
export function B({ p, s, m, r, cast = true, recv = false }: BoxProps) {
  return <mesh geometry={G.box} material={m} position={p} scale={s} rotation={r} castShadow={cast} receiveShadow={recv} />;
}
type CylProps = { p: V3; s: V3; m: MeshStandardMaterial; r?: V3; low?: boolean; cast?: boolean };
export function Cyl({ p, s, m, r, low, cast = false }: CylProps) {
  return <mesh geometry={low ? G.cylinderLow : G.cylinder} material={m} position={p} scale={s} rotation={r} castShadow={cast} />;
}
export function Ball({ p, s, m, low }: { p: V3; s: V3 | number; m: MeshStandardMaterial; low?: boolean }) {
  return <mesh geometry={low ? G.sphereLow : G.sphere} material={m} position={p} scale={s} castShadow />;
}

/** Objek kecil: hanya digambar saat kamera cukup dekat (LOD jarak). */
export function Near({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(() => { if (ref.current && ref.current.visible !== lod.near) ref.current.visible = lod.near; });
  return <group ref={ref} visible={lod.near}>{children}</group>;
}

/* ---------- Kursi ---------- */

export function Chair({ x, z, rot = 0, exec = false, tone = 'navy' }: { x: number; z: number; rot?: number; exec?: boolean; tone?: 'navy' | 'tan' | 'grey' }) {
  const s = exec ? 1.18 : 1;
  const seat = tone === 'tan' ? P.leatherTan : tone === 'grey' ? P.fabric : P.leather;
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {[0, 1, 2, 3, 4].map(i => (
        <B key={i} p={[Math.sin((i / 5) * Math.PI * 2) * 0.17, 0.05, Math.cos((i / 5) * Math.PI * 2) * 0.17]} s={[0.05, 0.035, 0.34]} m={P.alu}
          r={[0, (i / 5) * Math.PI * 2, 0]} cast={false} />
      ))}
      <Cyl p={[0, 0.27, 0]} s={[0.05, 0.4, 0.05]} m={P.silver} low />
      <B p={[0, 0.5, 0]} s={[0.5 * s, 0.09, 0.48 * s]} m={seat} />
      <B p={[0, 0.82 * (exec ? 1.12 : 1), -0.22 * s]} s={[0.46 * s, 0.5 * (exec ? 1.25 : 1), 0.07]} m={seat} r={[-0.1, 0, 0]} />
      <B p={[0, (exec ? 1.2 : 0.78), -0.245 * s]} s={[0.4 * s, 0.025, 0.02]} m={P.gold} cast={false} />
      <B p={[-0.27 * s, 0.68, -0.02]} s={[0.04, 0.03, 0.34]} m={P.black} cast={false} />
      <B p={[0.27 * s, 0.68, -0.02]} s={[0.04, 0.03, 0.34]} m={P.black} cast={false} />
      <B p={[-0.27 * s, 0.59, -0.02]} s={[0.025, 0.2, 0.025]} m={P.alu} cast={false} />
      <B p={[0.27 * s, 0.59, -0.02]} s={[0.025, 0.2, 0.025]} m={P.alu} cast={false} />
      {exec && <B p={[0, 1.38, -0.26]} s={[0.26, 0.16, 0.06]} m={seat} r={[-0.1, 0, 0]} />}
    </group>
  );
}

/* ---------- Layar dan logo ---------- */

export function Monitor({ p, ry = 0, off = false, color = '#5fb0ff', w = 0.56, h = 0.33 }: { p: V3; ry?: number; off?: boolean; color?: string; w?: number; h?: number }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Cyl p={[0, 0.006, 0]} s={[0.17, 0.012, 0.17]} m={P.graphite} low />
      <B p={[0, 0.1, 0]} s={[0.035, 0.2, 0.035]} m={P.graphite} cast={false} />
      <B p={[0, 0.2 + h / 2, 0]} s={[w + 0.03, h + 0.03, 0.03]} m={P.black} />
      <mesh position={[0, 0.2 + h / 2, 0.0165]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={off ? '#0a0f18' : color} emissive={off ? '#000000' : color} emissiveIntensity={off ? 0 : 0.85} />
      </mesh>
    </group>
  );
}

export function WallScreen({ p, w, h, kind, ry = 0 }: { p: V3; w: number; h: number; kind: DashKind; ry?: number }) {
  const map = dashTexture(kind);
  const m = tmat(`screen:${kind}`, () => ({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.3 }));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0, -0.03]} s={[w + 0.14, h + 0.14, 0.07]} m={P.black} />
      <B p={[0, 0, -0.0]} s={[w + 0.18, h + 0.18, 0.02]} m={P.gold} cast={false} />
      <mesh position={[0, 0, 0.012]} material={m}><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
}

/** Plakat logo Tactical Edukasi: pelat putih berbingkai emas dengan logo resmi tanpa mengubah bentuk atau warna. */
export function LogoPlaque({ p, size, ry = 0, caption }: { p: V3; size: number; ry?: number; caption?: string }) {
  const logo = useLogoTexture();
  const lw = size * 0.86; const lh = lw / LOGO_ASPECT;
  const plate = caption ? size * 1.28 : size;
  const cap = caption ? labelTexture(caption, { width: 768, height: 96, bg: '#0b1f45', fg: '#f1d98f', border: '#d4af37' }) : null;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0, 0]} s={[size * 1.08, plate * 1.04, 0.06]} m={P.gold} />
      <B p={[0, 0, 0.034]} s={[size, plate * 0.96, 0.025]} m={P.white} />
      {logo && (
        <mesh position={[0, caption ? size * 0.12 : 0, 0.05]}>
          <planeGeometry args={[lw, lh]} />
          <meshBasicMaterial map={logo} transparent toneMapped={false} alphaTest={0.02} />
        </mesh>
      )}
      {cap && (
        <mesh position={[0, -plate * 0.4, 0.05]}>
          <planeGeometry args={[size * 0.92, size * 0.115]} />
          <meshBasicMaterial map={cap} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

export function Neon({ p, w, text, color, ry = 0 }: { p: V3; w: number; text: string; color: string; ry?: number }) {
  const map = neonTexture(text, color);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0, -0.02]} s={[w + 0.2, w * 0.125 + 0.14, 0.04]} m={P.navyDeep} cast={false} />
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[w, w * 0.125]} />
        <meshBasicMaterial map={map} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ---------- Meja kerja ---------- */

type Mon = { dx: number; dz: number };
const ARRANGEMENTS: Record<number, Mon[]> = {
  1: [{ dx: 0.45, dz: -0.1 }],
  2: [{ dx: -0.22, dz: 0.02 }, { dx: 0.5, dz: -0.1 }],
  3: [{ dx: -0.5, dz: -0.05 }, { dx: 0.02, dz: 0.1 }, { dx: 0.52, dz: -0.05 }],
};

type WorkProps = {
  deskX: number; deskZ: number; status: string; code: string; monitors?: 1 | 2 | 3; showProps: boolean;
  variant?: 'white' | 'walnut' | 'navy'; children?: ReactNode;
};

export function Workstation({ deskX: x, deskZ: z, status, code, monitors = 1, showProps, variant = 'white', children }: WorkProps) {
  const visual = visualFor(status);
  const off = status === 'Nonaktif';
  const sitter: [number, number] = [x, z - 0.55];
  const top = variant === 'walnut' ? P.walnut : variant === 'navy' ? P.navy : P.white;
  const plate = labelTexture(code, { width: 256, height: 64, bg: '#0b1f45', fg: '#f1d98f', border: '#d4af37' });
  return (
    <group>
      <B p={[x, 0.735, z]} s={[1.34, 0.045, 0.78]} m={top} recv />
      <B p={[x, 0.757, z + 0.385]} s={[1.34, 0.012, 0.014]} m={P.gold} cast={false} />
      <B p={[x - 0.62, 0.36, z]} s={[0.04, 0.72, 0.7]} m={P.navyMid} />
      <B p={[x + 0.62, 0.36, z]} s={[0.04, 0.72, 0.7]} m={P.navyMid} />
      <B p={[x, 0.42, z + 0.3]} s={[1.2, 0.56, 0.025]} m={P.navy} />
      <B p={[x + 0.4, 0.34, z - 0.02]} s={[0.4, 0.52, 0.6]} m={P.navyMid} />
      <B p={[x + 0.4, 0.5, z + 0.285]} s={[0.36, 0.014, 0.012]} m={P.gold} cast={false} />
      <B p={[x + 0.4, 0.25, z + 0.285]} s={[0.36, 0.014, 0.012]} m={P.gold} cast={false} />
      <Chair x={sitter[0]} z={sitter[1]} />
      {ARRANGEMENTS[monitors]!.map((item, index) => {
        const mx = x + item.dx; const mz = z + item.dz;
        return <Monitor key={index} p={[mx, 0.758, mz]} ry={Math.atan2(sitter[0] - mx, sitter[1] - mz)} off={off} color={visual.color} />;
      })}
      <mesh position={[x - 0.42, 0.9, z + 0.375]} rotation={[-0.25, 0, 0]}>
        <planeGeometry args={[0.2, 0.05]} />
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
      {showProps && (
        <Near>
          <B p={[x - 0.02, 0.77, z - 0.14]} s={[0.4, 0.014, 0.13]} m={P.black} cast={false} />
          <B p={[x + 0.28, 0.77, z - 0.12]} s={[0.05, 0.014, 0.08]} m={P.black} cast={false} />
          <B p={[x - 0.45, 0.768, z - 0.05]} s={[0.2, 0.012, 0.28]} m={P.white} r={[0, 0.2, 0]} cast={false} />
          <B p={[x - 0.45, 0.78, z - 0.05]} s={[0.2, 0.012, 0.28]} m={P.ivory} r={[0, -0.1, 0]} cast={false} />
          <Cyl p={[x - 0.58, 0.8, z - 0.25]} s={[0.07, 0.09, 0.07]} m={P.white} low />
          <Cyl p={[x + 0.56, 0.88, z - 0.28]} s={[0.012, 0.22, 0.012]} m={P.alu} low />
          <B p={[x + 0.56, 1.0, z - 0.2]} s={[0.1, 0.03, 0.2]} m={P.alu} r={[0.25, 0, 0]} cast={false} />
        </Near>
      )}
      {status === 'Melakukan analisis' && <Hologram x={x + 0.95} y={1.0} z={z - 0.15} color={visual.color} />}
      {children}
    </group>
  );
}

export function Hologram({ x, y, z, color }: { x: number; y: number; z: number; color: string }) {
  const bars = useRef<Array<Mesh | null>>([null, null, null, null]);
  useFrame(state => {
    const t = state.clock.elapsedTime;
    bars.current.forEach((bar, index) => { if (bar) bar.scale.y = 0.18 + Math.abs(Math.sin(t * 1.6 + index * 1.1)) * 0.34; });
  });
  return (
    <group position={[x, y, z]}>
      <Cyl p={[0, -0.22, 0]} s={[0.34, 0.02, 0.34]} m={P.graphite} low />
      {[0, 1, 2, 3].map(index => (
        <mesh key={index} ref={node => { bars.current[index] = node; }} geometry={G.box} position={[(index - 1.5) * 0.1, 0, 0]} scale={[0.06, 0.3, 0.06]}>
          <meshBasicMaterial color={color} transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Furnitur ruang ---------- */

export function Sofa({ p, ry = 0, len = 2, tone = 'navy' }: { p: V3; ry?: number; len?: number; tone?: 'navy' | 'tan' | 'grey' | 'white' }) {
  const m = tone === 'tan' ? P.leatherTan : tone === 'grey' ? P.fabric : tone === 'white' ? P.fabricLight : P.leather;
  const seats = Math.max(1, Math.round(len / 0.7));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0.2, 0]} s={[len, 0.24, 0.85]} m={m} />
      <B p={[0, 0.58, -0.36]} s={[len, 0.56, 0.2]} m={m} />
      <B p={[-len / 2 + 0.09, 0.42, 0]} s={[0.18, 0.5, 0.85]} m={m} />
      <B p={[len / 2 - 0.09, 0.42, 0]} s={[0.18, 0.5, 0.85]} m={m} />
      {Array.from({ length: seats }, (_, i) => (
        <B key={i} p={[-len / 2 + 0.18 + ((i + 0.5) * (len - 0.36)) / seats, 0.4, 0.06]} s={[(len - 0.4) / seats - 0.02, 0.14, 0.6]} m={m} />
      ))}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
        <Cyl key={`${sx}${sz}`} p={[(sx ?? 1) * (len / 2 - 0.1), 0.04, (sz ?? 1) * 0.36]} s={[0.04, 0.08, 0.04]} m={P.gold} low />
      ))}
    </group>
  );
}

export function Armchair({ p, ry = 0, tone = 'navy' }: { p: V3; ry?: number; tone?: 'navy' | 'tan' | 'grey' }) {
  return <Sofa p={p} ry={ry} len={0.9} tone={tone} />;
}

export function CoffeeTable({ p, w = 1.1, d = 0.6, marble = true }: { p: V3; w?: number; d?: number; marble?: boolean }) {
  return (
    <group position={p}>
      <B p={[0, 0.4, 0]} s={[w, 0.04, d]} m={marble ? P.white : P.walnut} recv />
      <B p={[0, 0.425, d / 2]} s={[w, 0.012, 0.012]} m={P.gold} cast={false} />
      <B p={[-w / 2 + 0.06, 0.2, 0]} s={[0.04, 0.4, d - 0.1]} m={P.gold} />
      <B p={[w / 2 - 0.06, 0.2, 0]} s={[0.04, 0.4, d - 0.1]} m={P.gold} />
    </group>
  );
}

export function Rug({ p, s, tone = 'navy' }: { p: V3; s: [number, number]; tone?: 'navy' | 'ivory' | 'grey' }) {
  const m = tone === 'navy' ? mat('#18356b', { roughness: 1 }) : tone === 'ivory' ? mat('#e4dfd2', { roughness: 1 }) : mat('#8d97aa', { roughness: 1 });
  return (
    <group position={p}>
      <B p={[0, 0.012, 0]} s={[s[0], 0.012, s[1]]} m={m} cast={false} recv />
      <B p={[0, 0.02, 0]} s={[s[0] - 0.2, 0.004, s[1] - 0.2]} m={P.gold} cast={false} />
      <B p={[0, 0.024, 0]} s={[s[0] - 0.26, 0.004, s[1] - 0.26]} m={m} cast={false} />
    </group>
  );
}

function shelfMaterial(kind: 'books' | 'files'): MeshStandardMaterial {
  return tmat(`shelf:${kind}`, () => ({
    map: canvasTexture(`shelf:${kind}`, 512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#1a1410'; ctx.fillRect(0, 0, w, h);
      const rows = 5; const rh = h / rows; let seed = kind === 'books' ? 7 : 19;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const palette = kind === 'books' ? ['#14306b', '#8b1e2d', '#d4af37', '#2f7a52', '#e7e2d3', '#4b2c6f', '#c9d1dc', '#0b1f45'] : ['#c9d1dc', '#b9a77a', '#8aa0c0', '#e7e2d3', '#6e7f99'];
      for (let r = 0; r < rows; r += 1) {
        let x = 6;
        while (x < w - 10) {
          const bw = kind === 'books' ? 8 + rnd() * 16 : 30 + rnd() * 14; const bh = rh * (kind === 'books' ? 0.6 + rnd() * 0.32 : 0.8);
          ctx.fillStyle = palette[Math.floor(rnd() * palette.length)]!; ctx.fillRect(x, (r + 1) * rh - 8 - bh, bw, bh);
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + bw - 2, (r + 1) * rh - 8 - bh, 2, bh);
          if (kind === 'files') { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x + 4, (r + 1) * rh - 8 - bh * 0.7, bw - 8, 10); }
          x += bw + 2;
        }
        ctx.fillStyle = '#7a5a3a'; ctx.fillRect(0, (r + 1) * rh - 8, w, 8);
      }
    }),
    roughness: 0.7,
  }));
}

export function Bookshelf({ p, w = 2, h = 2.3, ry = 0, kind = 'books' }: { p: V3; w?: number; h?: number; ry?: number; kind?: 'books' | 'files' }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, h / 2, -0.04]} s={[w, h, 0.34]} m={P.walnut} recv />
      <mesh position={[0, h / 2, 0.136]} material={shelfMaterial(kind)}><planeGeometry args={[w - 0.1, h - 0.1]} /></mesh>
      <B p={[0, h + 0.015, 0]} s={[w + 0.04, 0.03, 0.38]} m={P.gold} cast={false} />
      <B p={[0, 0.5 * 0 + 0.04, 0.16]} s={[w, 0.08, 0.04]} m={P.walnut} cast={false} />
    </group>
  );
}

export function Plant({ x, z, tall = false }: { x: number; z: number; tall?: boolean }) {
  const hgt = tall ? 1.3 : 0.8;
  return (
    <group position={[x, 0, z]}>
      <Cyl p={[0, 0.2, 0]} s={[0.38, 0.4, 0.38]} m={P.terracotta} />
      <Cyl p={[0, 0.41, 0]} s={[0.34, 0.03, 0.34]} m={mat('#2a1f18', { roughness: 1 })} low />
      <Cyl p={[0, 0.4 + hgt * 0.3, 0]} s={[0.03, hgt * 0.6, 0.03]} m={mat('#5b4a30')} low />
      <Ball p={[0, 0.45 + hgt * 0.7, 0]} s={[0.36, hgt * 0.36, 0.36]} m={P.green} />
      <Ball p={[0.16, 0.4 + hgt * 0.55, 0.1]} s={[0.24, hgt * 0.26, 0.24]} m={P.greenLight} low />
      <Ball p={[-0.15, 0.4 + hgt * 0.5, -0.08]} s={[0.24, hgt * 0.24, 0.24]} m={P.greenLight} low />
    </group>
  );
}

export function Cabinet({ p, w = 1.1, h = 1.2, d = 0.5, ry = 0 }: { p: V3; w?: number; h?: number; d?: number; ry?: number }) {
  const rows = Math.max(2, Math.round(h / 0.3));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, h / 2, 0]} s={[w, h, d]} m={P.alu} recv />
      {Array.from({ length: rows }, (_, i) => (
        <group key={i}>
          <B p={[0, ((i + 0.5) * h) / rows, d / 2 + 0.004]} s={[w - 0.04, h / rows - 0.03, 0.012]} m={P.silver} cast={false} />
          <B p={[0, ((i + 0.5) * h) / rows, d / 2 + 0.018]} s={[0.18, 0.025, 0.02]} m={P.graphite} cast={false} />
        </group>
      ))}
    </group>
  );
}

export function Printer({ p, ry = 0 }: { p: V3; ry?: number }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0.9, 0]} s={[0.6, 0.3, 0.5]} m={P.white} />
      <B p={[0, 1.07, 0]} s={[0.58, 0.04, 0.48]} m={P.alu} cast={false} />
      <B p={[0, 0.9, 0.255]} s={[0.4, 0.04, 0.012]} m={P.black} cast={false} />
      <B p={[0.2, 0.94, 0.26]} s={[0.06, 0.02, 0.01]} m={P.ledCyan} cast={false} />
    </group>
  );
}

export function ServerRack({ p, ry = 0 }: { p: V3; ry?: number }) {
  const front = tmat('rack', () => ({
    map: canvasTexture('rack', 256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#0b0f17'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i += 1) {
        const y = 14 + i * 34; ctx.fillStyle = '#161d2b'; ctx.fillRect(14, y, w - 28, 28); ctx.fillStyle = '#26324a'; ctx.fillRect(18, y + 4, 90, 20);
        for (let k = 0; k < 6; k += 1) { ctx.fillStyle = (i * 7 + k * 3) % 5 === 0 ? '#fbbf24' : '#22d3ee'; ctx.fillRect(w - 110 + k * 14, y + 10, 6, 6); }
      }
    }),
    emissive: '#ffffff', roughness: 0.4,
  }));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 1.0, 0]} s={[0.72, 2.0, 0.8]} m={P.graphite} />
      <mesh position={[0, 1.0, 0.402]} material={front}><planeGeometry args={[0.64, 1.9]} /></mesh>
      <B p={[0, 2.01, 0]} s={[0.74, 0.03, 0.82]} m={P.silver} cast={false} />
    </group>
  );
}

export function Whiteboard({ p, w = 2, h = 1.1, ry = 0 }: { p: V3; w?: number; h?: number; ry?: number }) {
  const m = tmat('board', () => ({
    map: canvasTexture('board', 512, 256, (ctx, cw, ch) => {
      ctx.fillStyle = '#f7f9fc'; ctx.fillRect(0, 0, cw, ch); ctx.lineWidth = 3;
      const ink = ['#1d4ed8', '#b91c1c', '#047857']; ctx.font = '22px sans-serif';
      for (let i = 0; i < 5; i += 1) { ctx.strokeStyle = ink[i % 3]!; ctx.beginPath(); ctx.moveTo(30, 40 + i * 36); ctx.lineTo(140 + i * 55, 40 + i * 36); ctx.stroke(); }
      ctx.strokeStyle = '#1d4ed8'; ctx.strokeRect(330, 40, 140, 80); ctx.beginPath(); ctx.moveTo(400, 120); ctx.lineTo(400, 170); ctx.stroke(); ctx.strokeRect(330, 170, 140, 60);
    }),
    roughness: 0.3,
  }));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0, -0.01]} s={[w + 0.08, h + 0.08, 0.04]} m={P.alu} />
      <mesh position={[0, 0, 0.012]} material={m}><planeGeometry args={[w, h]} /></mesh>
      <B p={[0, -h / 2 - 0.04, 0.04]} s={[w * 0.5, 0.03, 0.06]} m={P.alu} cast={false} />
    </group>
  );
}

/** Partisi kaca premium berbingkai aluminium dan emas. */
export function GlassPartition({ p, len, h = 2.5, ry = 0 }: { p: V3; len: number; h?: number; ry?: number }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, h / 2, 0]} s={[0.04, h, len]} m={P.glass} cast={false} />
      <B p={[0, h, 0]} s={[0.07, 0.05, len]} m={P.gold} cast={false} />
      <B p={[0, 0.03, 0]} s={[0.07, 0.06, len]} m={P.alu} cast={false} />
      <B p={[0, h / 2, -len / 2]} s={[0.06, h, 0.06]} m={P.alu} cast={false} />
      <B p={[0, h / 2, len / 2]} s={[0.06, h, 0.06]} m={P.alu} cast={false} />
    </group>
  );
}

/* ---------- Ruang rapat ---------- */

export function ConferenceTable({ p, size = [2.6, 1.1], seats, oval = false, front = true, tone = 'navy' }:
  { p: V3; size?: [number, number]; seats: Array<[number, number]>; oval?: boolean; front?: boolean; tone?: 'navy' | 'walnut' }) {
  const [w, d] = size;
  const top = tone === 'walnut' ? P.walnut : P.navy;
  return (
    <group>
      <group position={p}>
        {oval ? (
          <mesh geometry={G.cylinder} material={top} scale={[w, 0.06, d]} position={[0, 0.74, 0]} castShadow receiveShadow />
        ) : (
          <B p={[0, 0.74, 0]} s={[w, 0.06, d]} m={top} recv />
        )}
        {oval ? (
          <mesh geometry={G.cylinder} material={P.gold} scale={[w + 0.02, 0.012, d + 0.02]} position={[0, 0.712, 0]} />
        ) : (
          <B p={[0, 0.712, 0]} s={[w + 0.02, 0.012, d + 0.02]} m={P.gold} cast={false} />
        )}
        <Cyl p={[0, 0.36, 0]} s={[0.5, 0.72, 0.5]} m={P.navyMid} />
        <Cyl p={[0, 0.03, 0]} s={[1.0, 0.06, 0.7]} m={P.alu} low />
      </group>
      {seats.map(([sx, sz]) => <Chair key={`${sx}:${sz}`} x={sx} z={sz} rot={0} exec />)}
      {front && seats.map(([sx]) => <Chair key={`f${sx}`} x={sx} z={p[2] + d / 2 + 0.55} rot={Math.PI} exec />)}
    </group>
  );
}

/* ---------- Studio kreatif ---------- */

export function SoftBox({ p, ry = 0, color = '#ffffff' }: { p: V3; ry?: number; color?: string }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {[0, 1, 2].map(i => <Cyl key={i} p={[Math.sin(i * 2.1) * 0.22, 0.65, Math.cos(i * 2.1) * 0.22]} s={[0.025, 1.3, 0.025]} m={P.graphite} r={[Math.cos(i * 2.1) * 0.18, 0, -Math.sin(i * 2.1) * 0.18]} low />)}
      <B p={[0, 1.55, 0]} s={[0.7, 0.9, 0.3]} m={P.black} />
      <B p={[0, 1.55, 0.155]} s={[0.62, 0.82, 0.012]} m={mat(color, { emissive: color, emissiveIntensity: 1.1 })} cast={false} />
    </group>
  );
}

export function CameraRig3D({ p, ry = 0 }: { p: V3; ry?: number }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {[0, 1, 2].map(i => <Cyl key={i} p={[Math.sin(i * 2.1) * 0.2, 0.5, Math.cos(i * 2.1) * 0.2]} s={[0.02, 1.0, 0.02]} m={P.graphite} r={[Math.cos(i * 2.1) * 0.2, 0, -Math.sin(i * 2.1) * 0.2]} low />)}
      <B p={[0, 1.12, 0]} s={[0.22, 0.17, 0.3]} m={P.black} />
      <Cyl p={[0, 1.12, 0.22]} s={[0.12, 0.16, 0.12]} m={P.graphite} r={[Math.PI / 2, 0, 0]} />
      <mesh position={[0, 1.12, 0.305]}><circleGeometry args={[0.05, 14]} /><meshBasicMaterial color="#1b3a6e" /></mesh>
    </group>
  );
}

export function PodcastTable({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Cyl p={[0, 0.74, 0]} s={[1.5, 0.06, 1.0]} m={P.walnut} />
      <Cyl p={[0, 0.712, 0]} s={[1.52, 0.012, 1.02]} m={P.gold} />
      <Cyl p={[0, 0.36, 0]} s={[0.4, 0.7, 0.4]} m={P.graphite} />
      {[-0.55, 0, 0.55].map((dx, index) => (
        <group key={dx} position={[dx, 0.77, 0.15 - (index === 1 ? 0.18 : 0)]}>
          <Cyl p={[0, 0.17, 0]} s={[0.012, 0.34, 0.012]} m={P.silver} low />
          <Cyl p={[0, 0.36, 0.0]} s={[0.07, 0.12, 0.07]} m={P.black} low />
          <mesh position={[0, 0.36, 0]} scale={[0.05, 0.05, 0.05]} geometry={G.torus} material={P.silver} rotation={[Math.PI / 2, 0, 0]} />
        </group>
      ))}
    </group>
  );
}

export function AcousticPanel({ p, w, h, ry = 0 }: { p: V3; w: number; h: number; ry?: number }) {
  const m = tmat('foam', () => ({
    map: canvasTexture('foam', 256, 256, (ctx, cw, ch) => {
      ctx.fillStyle = '#221a3f'; ctx.fillRect(0, 0, cw, ch);
      for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
        ctx.fillStyle = (x + y) % 2 ? '#3a2d6a' : '#14102a'; ctx.beginPath(); ctx.moveTo(x * 32, y * 32 + 32); ctx.lineTo(x * 32 + 16, y * 32); ctx.lineTo(x * 32 + 32, y * 32 + 32); ctx.fill();
      }
    }, { repeat: [Math.max(1, w / 1.4), Math.max(1, h / 1.4)] }),
    roughness: 1,
  }));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0, 0]} s={[w, h, 0.08]} m={P.navyDeep} />
      <mesh position={[0, 0, 0.045]} material={m}><planeGeometry args={[w - 0.1, h - 0.1]} /></mesh>
    </group>
  );
}

/* ---------- Resepsionis ---------- */

export function ReceptionDesk({ p, w = 3.2 }: { p: V3; w?: number }) {
  const sign = labelTexture('RESEPSIONIS', { width: 640, height: 96, bg: '#0b1f45', fg: '#f1d98f', border: '#d4af37' });
  return (
    <group position={p}>
      <B p={[0, 0.5, 0]} s={[w, 1.0, 0.8]} m={P.navy} recv />
      <B p={[0, 1.02, 0.05]} s={[w + 0.1, 0.06, 0.95]} m={P.white} recv />
      <B p={[0, 1.055, 0.5]} s={[w + 0.1, 0.012, 0.02]} m={P.gold} cast={false} />
      <B p={[0, 0.5, 0.41]} s={[w - 0.2, 0.7, 0.02]} m={P.goldSoft} cast={false} />
      <B p={[0, 0.5, 0.425]} s={[w - 0.5, 0.5, 0.01]} m={P.navyDeep} cast={false} />
      <mesh position={[0, 0.5, 0.435]}><planeGeometry args={[w * 0.6, w * 0.6 * 0.15]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      <Monitor p={[0.7, 1.05, -0.05]} ry={Math.PI} off={false} color="#5fb0ff" />
      <B p={[-0.8, 1.06, 0.1]} s={[0.22, 0.04, 0.3]} m={P.ivory} cast={false} />
    </group>
  );
}

export function Lamp({ p, color = '#ffe9b0' }: { p: V3; color?: string }) {
  return (
    <group position={p}>
      <Cyl p={[0, 0.7, 0]} s={[0.025, 1.4, 0.025]} m={P.gold} low />
      <Cyl p={[0, 0.05, 0]} s={[0.26, 0.05, 0.26]} m={P.graphite} low />
      <mesh position={[0, 1.45, 0]} geometry={G.cylinder} scale={[0.34, 0.26, 0.34]} material={mat(color, { emissive: color, emissiveIntensity: 0.7, roughness: 0.9 })} />
    </group>
  );
}
