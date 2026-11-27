import { CanvasTexture, SRGBColorSpace } from 'three';

/** 14 status resmi, urutan tetap (Blueprint X). Status berasal dari backend; modul ini hanya visual. */
export const STATUS_ORDER = [
  'Standby', 'Menerima tugas', 'Menunggu antrean', 'Berkoordinasi', 'Sedang bekerja',
  'Melakukan analisis', 'Melakukan rapat', 'Melakukan pemeriksaan', 'Melakukan revisi',
  'Menunggu persetujuan', 'Selesai', 'Terkendala', 'Anggaran terbatas', 'Nonaktif',
] as const;
export type StatusName = (typeof STATUS_ORDER)[number];

/** Lokasi tujuan karakter untuk suatu status. */
export type SpotKind = 'seat' | 'stand' | 'meet';

export type StatusVisual = { color: string; spot: SpotKind; icon: IconId };
export type IconId =
  | 'sleep' | 'alert' | 'dots' | 'swap' | 'gear' | 'chart' | 'people' | 'search' | 'edit'
  | 'clock' | 'check' | 'warn' | 'coin' | 'power';

export const STATUS_VISUALS: Record<StatusName, StatusVisual> = {
  Standby: { color: '#9fb0c6', spot: 'seat', icon: 'sleep' },
  'Menerima tugas': { color: '#5fb0ff', spot: 'seat', icon: 'alert' },
  'Menunggu antrean': { color: '#8aa0c0', spot: 'seat', icon: 'dots' },
  Berkoordinasi: { color: '#4fd1c5', spot: 'stand', icon: 'swap' },
  'Sedang bekerja': { color: '#3b82f6', spot: 'seat', icon: 'gear' },
  'Melakukan analisis': { color: '#a78bfa', spot: 'seat', icon: 'chart' },
  'Melakukan rapat': { color: '#f1d98f', spot: 'meet', icon: 'people' },
  'Melakukan pemeriksaan': { color: '#22d3ee', spot: 'seat', icon: 'search' },
  'Melakukan revisi': { color: '#f59e0b', spot: 'seat', icon: 'edit' },
  'Menunggu persetujuan': { color: '#d4af37', spot: 'stand', icon: 'clock' },
  Selesai: { color: '#34d399', spot: 'seat', icon: 'check' },
  Terkendala: { color: '#f87171', spot: 'seat', icon: 'warn' },
  'Anggaran terbatas': { color: '#fb923c', spot: 'seat', icon: 'coin' },
  Nonaktif: { color: '#64748b', spot: 'seat', icon: 'power' },
};

export function visualFor(status: string): StatusVisual & { known: boolean } {
  const visual = (STATUS_VISUALS as Record<string, StatusVisual | undefined>)[status];
  // Status tak dikenal tidak boleh tampil sebagai Standby: tandai sebagai tidak diketahui.
  return visual ? { ...visual, known: true } : { color: '#64748b', spot: 'seat', icon: 'power', known: false };
}

function drawIcon(ctx: CanvasRenderingContext2D, id: IconId, s: number) {
  const c = s / 2;
  ctx.lineWidth = s * 0.07;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const ring = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
  const dot = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const u = s * 0.2;
  switch (id) {
    case 'sleep':
      ctx.font = `bold ${s * 0.42}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Zz', c, c + 2); break;
    case 'alert': line(c, c - u * 1.2, c, c + u * 0.3); dot(c, c + u * 1.1, s * 0.05); break;
    case 'dots': dot(c - u, c, s * 0.055); dot(c, c, s * 0.055); dot(c + u, c, s * 0.055); break;
    case 'swap':
      line(c - u * 1.3, c - u * 0.5, c + u * 1.3, c - u * 0.5); line(c + u * 0.7, c - u * 1.1, c + u * 1.3, c - u * 0.5); line(c + u * 0.7, c, c + u * 1.3, c - u * 0.5);
      line(c + u * 1.3, c + u * 0.5, c - u * 1.3, c + u * 0.5); line(c - u * 0.7, c + u * 1.1 - u * 0.1, c - u * 1.3, c + u * 0.5); line(c - u * 0.7, c, c - u * 1.3, c + u * 0.5); break;
    case 'gear':
      ring(c, c, u * 0.8);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        line(c + Math.cos(a) * u * 0.95, c + Math.sin(a) * u * 0.95, c + Math.cos(a) * u * 1.4, c + Math.sin(a) * u * 1.4);
      }
      break;
    case 'chart':
      ctx.fillRect(c - u * 1.2, c, u * 0.6, u * 1.1); ctx.fillRect(c - u * 0.3, c - u * 0.7, u * 0.6, u * 1.8); ctx.fillRect(c + u * 0.6, c - u * 0.3, u * 0.6, u * 1.4); break;
    case 'people':
      dot(c - u * 0.7, c - u * 0.6, s * 0.07); dot(c + u * 0.7, c - u * 0.6, s * 0.07);
      ctx.beginPath(); ctx.arc(c - u * 0.7, c + u * 1.1, u * 0.8, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(c + u * 0.7, c + u * 1.1, u * 0.8, Math.PI, 0); ctx.stroke(); break;
    case 'search': ring(c - u * 0.25, c - u * 0.25, u * 0.9); line(c + u * 0.4, c + u * 0.4, c + u * 1.3, c + u * 1.3); break;
    case 'edit': line(c - u * 1.1, c + u * 1.1, c + u * 1.1, c - u * 1.1); line(c - u * 1.3, c + u * 1.3, c - u * 0.7, c + u * 1.2); break;
    case 'clock': ring(c, c, u * 1.3); line(c, c, c, c - u * 0.9); line(c, c, c + u * 0.7, c + u * 0.3); break;
    case 'check': ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(c - u * 1.2, c); ctx.lineTo(c - u * 0.3, c + u * 0.9); ctx.lineTo(c + u * 1.3, c - u * 0.9); ctx.stroke(); break;
    case 'warn':
      ctx.beginPath(); ctx.moveTo(c, c - u * 1.4); ctx.lineTo(c + u * 1.4, c + u * 1.1); ctx.lineTo(c - u * 1.4, c + u * 1.1); ctx.closePath(); ctx.stroke();
      line(c, c - u * 0.5, c, c + u * 0.35); dot(c, c + u * 0.75, s * 0.035); break;
    case 'coin':
      ring(c, c, u * 1.3); ctx.font = `bold ${s * 0.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Rp', c, c + 2); break;
    case 'power':
      ctx.beginPath(); ctx.arc(c, c + u * 0.1, u * 1.2, -Math.PI * 0.35, Math.PI * 1.35 + Math.PI * 0, false); ctx.stroke();
      line(c, c - u * 1.4, c, c - u * 0.1); break;
  }
}

/** Gambar ikon status sebagai canvas 128px (dipakai tekstur 3D dan legenda UI). */
export function renderStatusIcon(status: string, size = 128): HTMLCanvasElement {
  const { color, icon } = visualFor(status);
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = size * 0.04; ctx.strokeStyle = '#06101f'; ctx.stroke();
  drawIcon(ctx, icon, size);
  return canvas;
}

const textures = new Map<string, CanvasTexture>();
export function statusTexture(status: string): CanvasTexture {
  let texture = textures.get(status);
  if (!texture) {
    texture = new CanvasTexture(renderStatusIcon(status));
    texture.colorSpace = SRGBColorSpace;
    textures.set(status, texture);
  }
  return texture;
}

const urls = new Map<string, string>();
export function statusIconUrl(status: string): string {
  let url = urls.get(status);
  if (!url) { url = renderStatusIcon(status, 64).toDataURL('image/png'); urls.set(status, url); }
  return url;
}
