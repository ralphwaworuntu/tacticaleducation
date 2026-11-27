/**
 * Konfigurasi data Virtual AI Office. Seluruh angka layout, warna, ruangan, penempatan personel dan preset kamera
 * berada di sini agar desain dan aset mudah diganti saat referensi visual final tiba.
 */

export const THEME = {
  navy: '#0b1f45',
  navyMid: '#14306b',
  navyDeep: '#06101f',
  gold: '#d4af37',
  goldLight: '#f1d98f',
  silver: '#c9d1dc',
  silverDark: '#8b97a8',
  white: '#f5f7fa',
  glass: '#9cc4ff',
} as const;

export const BUILDING = { width: 16, depth: 9, floorHeight: 3.3, slab: 0.28 } as const;
export const FLOOR_LEVELS = [5, 4, 3, 2, 1] as const;
export type FloorLevel = (typeof FLOOR_LEVELS)[number];

export const floorBase = (level: number) => (level - 1) * BUILDING.floorHeight;
/** Jalur jalan karakter di bagian depan lantai. */
export const CORRIDOR_Z = 3.1;
export const PARTITION_END_Z = 1.5;

export type RoomDef = { id: string; floor: FloorLevel; name: string; x0: number; x1: number; tint: string };

const common = (floor: FloorLevel, name: string): RoomDef =>
  ({ id: `r${floor}-meet`, floor, name, x0: 3.5, x1: 8, tint: '#dfe6f1' });

export const ROOMS: readonly RoomDef[] = [
  { id: 'r5-dir', floor: 5, name: 'Kantor Direktur', x0: -8, x1: -3.8, tint: '#f1e6c4' },
  { id: 'r5-exec', floor: 5, name: 'Ruang Eksekutif', x0: -3.8, x1: 3.5, tint: '#e3e9f4' },
  common(5, 'Ruang Rapat Eksekutif'),
  { id: 'r4-materi', floor: 4, name: 'Penyusunan Materi & Perpustakaan', x0: -8, x1: -4.6, tint: '#e3e9f4' },
  { id: 'r4-soal', floor: 4, name: 'Bank Soal & Standardisasi', x0: -4.6, x1: -0.9, tint: '#eaeef6' },
  { id: 'r4-eval', floor: 4, name: 'Evaluasi Akademik', x0: -0.9, x1: 3.5, tint: '#e3e9f4' },
  common(4, 'Area Diskusi Akademik'),
  { id: 'r3-design', floor: 3, name: 'Studio Desain & Video Editing', x0: -8, x1: -2.2, tint: '#e6e0f2' },
  { id: 'r3-mkt', floor: 3, name: 'Marketing & Media Sosial', x0: -2.2, x1: 3.5, tint: '#eaeef6' },
  common(3, 'Studio Podcast & Konten'),
  { id: 'r2-fin', floor: 2, name: 'Ruang Keuangan', x0: -8, x1: -2.2, tint: '#e3ede8' },
  { id: 'r2-dev', floor: 2, name: 'Ruang Teknologi & Monitoring', x0: -2.2, x1: 3.5, tint: '#e3e9f4' },
  common(2, 'Ruang Analisis Data'),
  { id: 'r1-sek', floor: 1, name: 'Sekretariat', x0: -8, x1: -4.6, tint: '#e3e9f4' },
  { id: 'r1-adm', floor: 1, name: 'Administrasi', x0: -4.6, x1: -0.9, tint: '#eaeef6' },
  { id: 'r1-lap', floor: 1, name: 'Pelaporan & Hubungan Orang Tua', x0: -0.9, x1: 3.5, tint: '#e3e9f4' },
  common(1, 'Resepsionis & Ruang Tunggu'),
];

export const roomsOf = (floor: number) => ROOMS.filter(room => room.floor === floor);
export const roomCenter = (room: RoomDef): [number, number] => [(room.x0 + room.x1) / 2, -0.5];

export type HairStyle = 'short' | 'side' | 'long' | 'bob' | 'bun' | 'ponytail';
export type Outfit = 'suit' | 'blazer' | 'smart';
export type Face = {
  eye: string; brow: number; lip: string; nose: number; eyeSize: number;
  stubble?: boolean; glasses?: 'round' | 'rect'; freckles?: boolean;
};
export type Appearance = {
  gender: 'm' | 'f'; skin: string; hair: string; hairStyle: HairStyle; outfit: Outfit;
  jacket: string; shirt: string; accent: string; build: number; height: number; face: Face; headset?: boolean;
};

export type StationDef = {
  code: string; floor: FloorLevel; roomId: string; desk: [number, number]; look: Appearance;
  monitors: 1 | 2 | 3; variant?: 'white' | 'walnut' | 'navy';
};

const navy = '#10244f';
const graphite = '#232b38';
const slate = '#2c3a55';
const wine = '#4a1f3d';

/** Penampilan tiap personel (fiktif). Mudah diganti oleh aset karakter final. */
export const STATIONS: readonly StationDef[] = [
  { code: 'TAI-01', floor: 5, roomId: 'r5-exec', desk: [-2.6, -2.8], monitors: 2, variant: 'walnut',
    look: { gender: 'm', skin: '#d9a77c', hair: '#2a2523', hairStyle: 'side', outfit: 'suit', jacket: navy, shirt: '#f5f7fa', accent: '#d4af37', build: 1.06, height: 1.02,
      face: { eye: '#3b2a1c', brow: 1.2, lip: '#b0605a', nose: 1.05, eyeSize: 1, glasses: 'rect' } } },
  { code: 'TAI-12', floor: 5, roomId: 'r5-exec', desk: [-0.4, -2.8], monitors: 1, variant: 'walnut',
    look: { gender: 'f', skin: '#b9825a', hair: '#1f1612', hairStyle: 'bun', outfit: 'blazer', jacket: graphite, shirt: '#e8ecf4', accent: '#c9d1dc', build: 0.92, height: 0.96,
      face: { eye: '#2a1b12', brow: 0.9, lip: '#9a4a4c', nose: 0.9, eyeSize: 1.1, glasses: 'round' } } },
  { code: 'TAI-13', floor: 5, roomId: 'r5-exec', desk: [1.8, -2.8], monitors: 2, variant: 'walnut',
    look: { gender: 'f', skin: '#eac9a6', hair: '#3a261a', hairStyle: 'long', outfit: 'blazer', jacket: slate, shirt: '#f1e6c4', accent: '#d4af37', build: 0.93, height: 0.97,
      face: { eye: '#4a3a2a', brow: 0.85, lip: '#c4686a', nose: 0.85, eyeSize: 1.1 } } },
  { code: 'TAI-05', floor: 4, roomId: 'r4-materi', desk: [-6.3, -2.8], monitors: 2,
    look: { gender: 'm', skin: '#c68f66', hair: '#161616', hairStyle: 'short', outfit: 'suit', jacket: slate, shirt: '#f2f4f8', accent: '#f1d98f', build: 1.03, height: 1.0,
      face: { eye: '#2b1d12', brow: 1.3, lip: '#9b5a50', nose: 1.1, eyeSize: 0.95, stubble: true } } },
  { code: 'TAI-06', floor: 4, roomId: 'r4-soal', desk: [-2.75, -2.8], monitors: 2,
    look: { gender: 'f', skin: '#e2b48c', hair: '#4b3426', hairStyle: 'long', outfit: 'blazer', jacket: navy, shirt: '#ffffff', accent: '#c9d1dc', build: 0.92, height: 0.96,
      face: { eye: '#3a2a1c', brow: 0.9, lip: '#bd6a68', nose: 0.9, eyeSize: 1.1, freckles: true } } },
  { code: 'TAI-07', floor: 4, roomId: 'r4-eval', desk: [1.3, -2.8], monitors: 2,
    look: { gender: 'm', skin: '#a8714b', hair: '#101010', hairStyle: 'short', outfit: 'suit', jacket: graphite, shirt: '#dfe6f2', accent: '#d4af37', build: 1.08, height: 1.03,
      face: { eye: '#1f150e', brow: 1.35, lip: '#8c4f46', nose: 1.15, eyeSize: 0.95, glasses: 'round' } } },
  { code: 'TAI-09', floor: 3, roomId: 'r3-design', desk: [-5.1, -2.8], monitors: 3, variant: 'navy',
    look: { gender: 'f', skin: '#e8c3a0', hair: '#6a3fa0', hairStyle: 'ponytail', outfit: 'smart', jacket: '#1d2a5c', shirt: '#f5e9ff', accent: '#a78bfa', build: 0.91, height: 0.96,
      face: { eye: '#3b2a4a', brow: 0.8, lip: '#c9566f', nose: 0.8, eyeSize: 1.15 }, headset: true } },
  { code: 'TAI-10', floor: 3, roomId: 'r3-mkt', desk: [0.6, -2.8], monitors: 2, variant: 'navy',
    look: { gender: 'f', skin: '#c99870', hair: '#241b16', hairStyle: 'bob', outfit: 'blazer', jacket: wine, shirt: '#f4eee4', accent: '#f1d98f', build: 0.92, height: 0.96,
      face: { eye: '#2a1b12', brow: 1.0, lip: '#a63f50', nose: 0.9, eyeSize: 1.1 } } },
  { code: 'TAI-08', floor: 2, roomId: 'r2-fin', desk: [-5.1, -2.8], monitors: 2,
    look: { gender: 'm', skin: '#d6a07a', hair: '#1a1a1a', hairStyle: 'side', outfit: 'suit', jacket: graphite, shirt: '#f2f4f8', accent: '#d4af37', build: 1.05, height: 1.0,
      face: { eye: '#2d1f14', brow: 1.15, lip: '#a95b55', nose: 1.0, eyeSize: 1.0 } } },
  { code: 'TAI-11', floor: 2, roomId: 'r2-dev', desk: [0.6, -2.8], monitors: 3,
    look: { gender: 'm', skin: '#f0d2b0', hair: '#2d2d2d', hairStyle: 'short', outfit: 'smart', jacket: '#16233f', shirt: '#cfe9f5', accent: '#22d3ee', build: 1.0, height: 1.01,
      face: { eye: '#334155', brow: 1.0, lip: '#c07a70', nose: 0.95, eyeSize: 1.0, glasses: 'rect' } } },
  { code: 'TAI-02', floor: 1, roomId: 'r1-sek', desk: [-6.3, -2.8], monitors: 1,
    look: { gender: 'f', skin: '#e0b088', hair: '#3b2a20', hairStyle: 'long', outfit: 'blazer', jacket: navy, shirt: '#ffffff', accent: '#d4af37', build: 0.91, height: 0.96,
      face: { eye: '#3a2a1c', brow: 0.85, lip: '#c0626a', nose: 0.85, eyeSize: 1.12 }, headset: true } },
  { code: 'TAI-03', floor: 1, roomId: 'r1-adm', desk: [-2.75, -2.8], monitors: 2,
    look: { gender: 'm', skin: '#b57f58', hair: '#171717', hairStyle: 'short', outfit: 'smart', jacket: slate, shirt: '#e8ecf4', accent: '#c9d1dc', build: 1.02, height: 1.0,
      face: { eye: '#24170e', brow: 1.25, lip: '#94554c', nose: 1.1, eyeSize: 0.95, stubble: true } } },
  { code: 'TAI-04', floor: 1, roomId: 'r1-lap', desk: [1.3, -2.8], monitors: 2,
    look: { gender: 'f', skin: '#ecc6a0', hair: '#4a2f23', hairStyle: 'bun', outfit: 'blazer', jacket: graphite, shirt: '#f3e3ee', accent: '#f1d98f', build: 0.92, height: 0.97,
      face: { eye: '#4a3a2a', brow: 0.85, lip: '#b95b6a', nose: 0.85, eyeSize: 1.1, glasses: 'round' } } },
];
export const stationOf = (code: string) => STATIONS.find(station => station.code === code);

/** Meja rapat per lantai pada zona bersama (x 3.5 hingga 8). */
export const MEETING = {
  center: [5.9, -0.2] as [number, number],
  size: [2.6, 1.1] as [number, number],
  /** Kursi sisi belakang, menghadap kamera. Urutan dipakai sesuai urutan personel pada lantai. */
  seats: [[5.0, -1.2], [5.9, -1.2], [6.8, -1.2]] as Array<[number, number]>,
  /** Jalur belakang kursi agar karakter tidak menembus meja. */
  walkZ: -2.3,
  entryX: 4.0,
};

export type CameraPreset = { position: [number, number, number]; target: [number, number, number] };

/** Azimut kamera isometrik (radian dari sumbu +z menuju +x) dan elevasi default. */
export const ISO = { azimuth: Math.PI / 4, elevation: 0.6, fov: 24 };

export function isoPosition(target: [number, number, number], distance: number, azimuth = ISO.azimuth, elevation = ISO.elevation): [number, number, number] {
  const horizontal = Math.cos(elevation) * distance;
  return [target[0] + Math.sin(azimuth) * horizontal, target[1] + Math.sin(elevation) * distance, target[2] + Math.cos(azimuth) * horizontal];
}

export type QualityId = 'high' | 'balanced' | 'lite';
export type QualityProfile = {
  id: QualityId; label: string; dpr: [number, number]; shadows: boolean; shadowMap: number; antialias: boolean;
  segments: number; labels: 'all' | 'focus'; props: boolean;
};
export const QUALITY: Record<QualityId, QualityProfile> = {
  high: { id: 'high', label: 'Tinggi', dpr: [1, 2], shadows: true, shadowMap: 2048, antialias: true, segments: 20, labels: 'all', props: true },
  balanced: { id: 'balanced', label: 'Seimbang', dpr: [1, 1.5], shadows: true, shadowMap: 1024, antialias: true, segments: 12, labels: 'all', props: true },
  lite: { id: 'lite', label: 'Ringan', dpr: [1, 1], shadows: false, shadowMap: 512, antialias: false, segments: 8, labels: 'focus', props: false },
};
