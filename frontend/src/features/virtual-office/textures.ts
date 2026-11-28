import { useEffect, useState } from 'react';
import type { CanvasTexture, MeshStandardMaterial, Texture } from 'three';
import { cachedTexture, canvasTexture, tmat } from './shared';

/** Seluruh tekstur dibuat prosedural pada kanvas lokal: tanpa unduhan eksternal dan tanpa aset berlisensi. */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type FloorKind = 'marble' | 'walnut' | 'oak' | 'carpet' | 'tile' | 'concrete' | 'studio';

/** Jenis lantai per ruangan: setiap ruangan memiliki material berbeda sesuai fungsinya. */
export const ROOM_FLOOR: Record<string, FloorKind> = {
  'r5-dir': 'walnut', 'r5-exec': 'marble', 'r5-meet': 'carpet',
  'r4-materi': 'oak', 'r4-soal': 'tile', 'r4-eval': 'carpet', 'r4-meet': 'oak',
  'r3-design': 'studio', 'r3-mkt': 'carpet', 'r3-meet': 'studio',
  'r2-fin': 'marble', 'r2-dev': 'tile', 'r2-meet': 'carpet',
  'r1-sek': 'oak', 'r1-adm': 'tile', 'r1-lap': 'oak', 'r1-meet': 'marble',
};

function drawFloor(kind: FloorKind, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const r = rng(kind.length * 977 + w);
  switch (kind) {
    case 'walnut': case 'oak': {
      const base = kind === 'walnut' ? [74, 48, 34] : [176, 138, 98];
      const plank = h / 8;
      for (let i = 0; i < 8; i += 1) {
        const shade = (r() - 0.5) * 22;
        ctx.fillStyle = `rgb(${base[0]! + shade}, ${base[1]! + shade * 0.8}, ${base[2]! + shade * 0.6})`;
        ctx.fillRect(0, i * plank, w, plank);
        for (let g = 0; g < 26; g += 1) {
          ctx.strokeStyle = `rgba(0,0,0,${0.04 + r() * 0.07})`;
          ctx.beginPath(); const y = i * plank + r() * plank; ctx.moveTo(0, y); ctx.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 6, w * 0.7, y + (r() - 0.5) * 6, w, y); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, i * plank, w, 1.5);
        const joint = r() * w; ctx.fillRect(joint, i * plank, 1.5, plank);
      }
      break;
    }
    case 'marble': {
      const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f4f5f8'); g.addColorStop(1, '#e3e6ee');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i += 1) {
        ctx.strokeStyle = i % 4 === 0 ? 'rgba(212,175,55,0.55)' : 'rgba(120,130,150,0.28)';
        ctx.lineWidth = 0.6 + r() * 1.4;
        ctx.beginPath(); let x = r() * w; let y = 0; ctx.moveTo(x, y);
        while (y < h) { x += (r() - 0.5) * 70; y += 22 + r() * 30; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(70,80,100,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h);
      break;
    }
    case 'carpet': {
      ctx.fillStyle = '#16315f'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i += 1) { ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,20'},${0.03 + r() * 0.05})`; ctx.fillRect(r() * w, r() * h, 2, 2); }
      ctx.strokeStyle = 'rgba(212,175,55,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, w - 12, h - 12);
      break;
    }
    case 'tile': {
      ctx.fillStyle = '#e8ecf3'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(100,112,135,0.45)'; ctx.lineWidth = 2;
      for (let i = 0; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo((i * w) / 2, 0); ctx.lineTo((i * w) / 2, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, (i * h) / 2); ctx.lineTo(w, (i * h) / 2); ctx.stroke(); }
      for (let i = 0; i < 500; i += 1) { ctx.fillStyle = `rgba(90,100,120,${r() * 0.05})`; ctx.fillRect(r() * w, r() * h, 3, 3); }
      break;
    }
    case 'studio': {
      ctx.fillStyle = '#586079'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i += 1) { ctx.fillStyle = `rgba(255,255,255,${r() * 0.07})`; ctx.fillRect(r() * w, r() * h, 3, 3); }
      ctx.strokeStyle = 'rgba(190,170,255,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h);
      break;
    }
    default: {
      ctx.fillStyle = '#c3c8d2'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i += 1) { ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '40,50,70'},${r() * 0.06})`; ctx.fillRect(r() * w, r() * h, 2, 2); }
    }
  }
}

/** Material lantai untuk ruangan selebar width dan sedalam depth (satuan dunia). */
export function floorMaterial(kind: FloorKind, width: number, depth: number): MeshStandardMaterial {
  const tile = kind === 'marble' || kind === 'tile' ? 2.4 : kind === 'carpet' ? 3 : 3.2;
  const key = `floor:${kind}:${width.toFixed(1)}:${depth.toFixed(1)}`;
  return tmat(key, () => ({
    map: canvasTexture(`ft:${key}`, 256, 256, (ctx, w, h) => drawFloor(kind, ctx, w, h), { repeat: [width / tile, depth / tile], anisotropy: 8 }),
    roughness: kind === 'marble' ? 0.22 : kind === 'carpet' ? 0.95 : kind === 'tile' ? 0.35 : 0.5,
    metalness: kind === 'marble' ? 0.12 : 0.04,
  }));
}

/** Dinding plester putih hangat dengan alur panel halus. */
export function wallMaterial(tone: 'light' | 'navy' = 'light'): MeshStandardMaterial {
  return tmat(`wall:${tone}`, () => ({
    map: canvasTexture(`wt:${tone}`, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = tone === 'light' ? '#eef1f6' : '#0f2552'; ctx.fillRect(0, 0, w, h);
      const r = rng(31);
      for (let i = 0; i < 700; i += 1) { ctx.fillStyle = `rgba(${tone === 'light' ? '60,70,95' : '180,200,255'},${r() * 0.035})`; ctx.fillRect(r() * w, r() * h, 3, 3); }
      ctx.fillStyle = tone === 'light' ? 'rgba(90,100,130,0.12)' : 'rgba(255,255,255,0.07)'; ctx.fillRect(w / 2 - 1, 0, 2, h);
    }, { repeat: [6, 1] }),
    roughness: 0.85, metalness: 0,
  }));
}

/** Kaca jendela dengan gradien langit kota senja, bersifat emisif lembut. */
export function skyWindowMaterial(): MeshStandardMaterial {
  return tmat('sky', () => {
    const map = canvasTexture('sky', 512, 128, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6aa7ff'); g.addColorStop(0.6, '#bcd8ff'); g.addColorStop(1, '#f1d98f');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const r = rng(5); ctx.fillStyle = 'rgba(25,45,95,0.55)';
      for (let x = 0; x < w; x += 22) { const bh = 20 + r() * 52; ctx.fillRect(x, h - bh, 18, bh); }
    });
    return { map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.2, metalness: 0 };
  });
}

/* ---------- Layar dashboard (statis, bertanda simulasi) ---------- */

export type DashKind = 'command' | 'finance' | 'academic' | 'social' | 'uptime' | 'timeline' | 'design' | 'reports' | 'archive';

function frame(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, accent: string) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1a3a'); g.addColorStop(1, '#06101f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 6);
  ctx.fillStyle = '#e7c978'; ctx.font = `bold ${h * 0.085}px "Segoe UI", Arial, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(title, w * 0.03, h * 0.11);
  ctx.fillStyle = 'rgba(241,217,143,0.8)'; ctx.font = `bold ${h * 0.05}px sans-serif`; ctx.textAlign = 'right'; ctx.fillText('SIMULASI', w * 0.97, h * 0.11);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(w * 0.03, h * 0.19); ctx.lineTo(w * 0.97, h * 0.19); ctx.stroke();
}

function bars(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number, color: string, seed: number) {
  const r = rng(seed); const bw = w / n;
  for (let i = 0; i < n; i += 1) { const bh = h * (0.25 + r() * 0.7); ctx.fillStyle = color; ctx.fillRect(x + i * bw + bw * 0.15, y + h - bh, bw * 0.7, bh); }
}
function line(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, seed: number) {
  const r = rng(seed); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath();
  let v = 0.5; for (let i = 0; i <= 24; i += 1) { v = Math.min(0.95, Math.max(0.1, v + (r() - 0.45) * 0.2)); const px = x + (i / 24) * w; const py = y + h - v * h; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.stroke();
}

export function dashTexture(kind: DashKind): CanvasTexture {
  return canvasTexture(`dash:${kind}`, 768, 384, (ctx, w, h) => {
    const titles: Record<DashKind, [string, string]> = {
      command: ['EXECUTIVE COMMAND CENTER', '#d4af37'], finance: ['DASHBOARD KEUANGAN', '#34d399'], academic: ['EVALUASI AKADEMIK', '#5fb0ff'],
      social: ['MONITORING MEDIA SOSIAL', '#a78bfa'], uptime: ['MONITORING WEBSITE & SISTEM', '#22d3ee'], timeline: ['TIMELINE EDITING VIDEO', '#f59e0b'],
      design: ['PAPAN DESAIN', '#f472b6'], reports: ['LAPORAN KEGIATAN HARIAN', '#4fd1c5'], archive: ['DOKUMENTASI & ARSIP', '#8aa0c0'],
    };
    const [title, accent] = titles[kind];
    frame(ctx, w, h, title, accent);
    const body = { x: w * 0.04, y: h * 0.25, w: w * 0.92, h: h * 0.68 };
    switch (kind) {
      case 'command': {
        const r = rng(9);
        for (let i = 0; i < 13; i += 1) {
          const cx = body.x + (i % 7) * (body.w / 7) + 40; const cy = body.y + Math.floor(i / 7) * 120 + 50;
          ctx.fillStyle = ['#3b82f6', '#34d399', '#d4af37', '#a78bfa', '#22d3ee'][Math.floor(r() * 5)]!; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e5ecf8'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`TAI-${String(i + 1).padStart(2, '0')}`, cx, cy + 44);
        }
        bars(ctx, body.x + body.w * 0.0, body.y + 150, body.w, 80, 40, 'rgba(95,176,255,0.7)', 3);
        break;
      }
      case 'finance': bars(ctx, body.x, body.y, body.w * 0.5, body.h, 10, '#34d399', 4); line(ctx, body.x + body.w * 0.55, body.y, body.w * 0.45, body.h * 0.55, '#d4af37', 7); line(ctx, body.x + body.w * 0.55, body.y + body.h * 0.6, body.w * 0.45, body.h * 0.4, '#5fb0ff', 8); break;
      case 'academic': bars(ctx, body.x, body.y, body.w * 0.6, body.h, 14, '#5fb0ff', 5); line(ctx, body.x + body.w * 0.64, body.y, body.w * 0.36, body.h, '#f1d98f', 6); break;
      case 'social': {
        const r = rng(11);
        for (let i = 0; i < 6; i += 1) { const x = body.x + (i % 3) * (body.w / 3); const y = body.y + Math.floor(i / 3) * (body.h / 2); ctx.fillStyle = `hsl(${250 + r() * 60},55%,${30 + r() * 15}%)`; ctx.fillRect(x + 6, y + 6, body.w / 3 - 12, body.h / 2 - 12); ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${Math.floor(r() * 90 + 10)}K`, x + body.w / 6, y + body.h / 4 + 8); }
        break;
      }
      case 'uptime': line(ctx, body.x, body.y, body.w, body.h * 0.55, '#22d3ee', 12); for (let i = 0; i < 30; i += 1) { ctx.fillStyle = i === 17 ? '#fbbf24' : '#34d399'; ctx.fillRect(body.x + i * (body.w / 30) + 1, body.y + body.h * 0.7, body.w / 30 - 3, 40); } break;
      case 'timeline': {
        const r = rng(14); ctx.fillStyle = '#111a30'; ctx.fillRect(body.x, body.y, body.w, body.h * 0.5); ctx.fillStyle = '#0b1220'; ctx.fillRect(body.x + body.w * 0.3, body.y + 10, body.w * 0.4, body.h * 0.5 - 20);
        for (let t = 0; t < 3; t += 1) { let x = body.x; while (x < body.x + body.w - 30) { const lw = 40 + r() * 110; ctx.fillStyle = ['#f59e0b', '#a78bfa', '#22d3ee'][t]!; ctx.fillRect(x, body.y + body.h * 0.58 + t * 28, Math.min(lw, body.x + body.w - x - 4), 22); x += lw + 4; } }
        break;
      }
      case 'design': { const cols = ['#d4af37', '#0b1f45', '#c9d1dc', '#f5f7fa', '#f472b6', '#22d3ee']; cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(body.x + i * (body.w / 6) + 4, body.y, body.w / 6 - 8, body.h * 0.45); }); ctx.strokeStyle = '#e7c978'; ctx.lineWidth = 3; ctx.strokeRect(body.x + 20, body.y + body.h * 0.55, body.w * 0.3, body.h * 0.4); ctx.beginPath(); ctx.arc(body.x + body.w * 0.6, body.y + body.h * 0.75, 50, 0, Math.PI * 2); ctx.stroke(); break; }
      case 'reports': case 'archive': { const r = rng(21); for (let i = 0; i < 9; i += 1) { ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(body.x, body.y + i * 28, body.w * (0.4 + r() * 0.55), 18); } break; }
    }
  });
}

/** Papan merek puncak gedung: nama emas metalik dan tagline perak pada panel navy. */
export function brandTexture(): CanvasTexture {
  return canvasTexture('brand', 2048, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0d2554'); bg.addColorStop(1, '#06142e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const gold = ctx.createLinearGradient(0, h * 0.18, 0, h * 0.62);
    gold.addColorStop(0, '#fff4c4'); gold.addColorStop(0.35, '#e7c978'); gold.addColorStop(0.55, '#b68a1e'); gold.addColorStop(0.75, '#f1d98f'); gold.addColorStop(1, '#8a6a12');
    ctx.font = `800 ${h * 0.34}px "Segoe UI", Arial, sans-serif`;
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    ctx.fillStyle = gold; ctx.fillText('TACTICAL AI OFFICE', w / 2, h * 0.4, w * 0.94);
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(255,244,196,0.85)'; ctx.lineWidth = 2.5; ctx.strokeText('TACTICAL AI OFFICE', w / 2, h * 0.4, w * 0.94);
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.68); ctx.lineTo(w * 0.88, h * 0.68); ctx.stroke();
    ctx.fillStyle = '#e3e8f1'; ctx.font = `600 ${h * 0.115}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('INTELLIGENT  •  INTEGRATED  •  EFFICIENT', w / 2, h * 0.83, w * 0.9);
  }, { anisotropy: 8 });
}

export function neonTexture(text: string, color: string): CanvasTexture {
  return canvasTexture(`neon:${text}`, 1536, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${h * 0.5}px "Segoe UI", Arial, sans-serif`;
    ctx.shadowColor = color; ctx.shadowBlur = 28; ctx.fillStyle = color; ctx.fillText(text, w / 2, h / 2, w * 0.95); ctx.fillText(text, w / 2, h / 2, w * 0.95);
    ctx.shadowBlur = 0; ctx.fillStyle = '#ffffff'; ctx.fillText(text, w / 2, h / 2, w * 0.95);
  });
}

/* ---------- Logo resmi Tactical Edukasi (berkas Logo_tactical.png, tidak dimodifikasi bentuk/warnanya) ---------- */

const LOGO_URL = '/Logo_tactical.png';
let logoCanvas: HTMLCanvasElement | null = null;
let logoLoading: Promise<void> | null = null;

function loadLogo(): Promise<void> {
  if (logoCanvas) return Promise.resolve();
  logoLoading ??= new Promise<void>(resolve => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const width = 1536; const height = Math.round((image.naturalHeight / image.naturalWidth) * width);
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, 0, 0, width, height); logoCanvas = canvas; }
      resolve();
    };
    image.onerror = () => resolve();
    image.src = LOGO_URL;
  });
  return logoLoading;
}

export const LOGO_ASPECT = 3698 / 3367;

/** Texture logo; null sampai berkas termuat. Plakat tetap tampil tanpa logo selama memuat. */
export function useLogoTexture(): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(() => cachedTexture('logo') ?? null);
  useEffect(() => {
    let live = true;
    const existing = cachedTexture('logo');
    if (existing) {
      void Promise.resolve().then(() => { if (live) setTexture(existing); });
      return () => { live = false; };
    }
    void loadLogo().then(() => {
      if (!live || !logoCanvas) return;
      const source = logoCanvas;
      setTexture(canvasTexture('logo', source.width, source.height, (ctx, w, h) => { ctx.drawImage(source, 0, 0, w, h); }, { anisotropy: 16 }));
    });
    return () => { live = false; };
  }, []);
  return texture;
}
