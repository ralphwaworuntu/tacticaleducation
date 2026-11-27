import { CanvasTexture, SRGBColorSpace } from 'three';

export type LabelStyle = { width: number; height: number; bg: string; fg: string; border?: string; font?: string };
const cache = new Map<string, CanvasTexture>();

/** Papan nama dari canvas 2D. Tidak memakai font eksternal (CSP lokal memblokir CDN font). */
export function labelTexture(text: string, style: LabelStyle): CanvasTexture {
  const key = text + JSON.stringify(style);
  let texture = cache.get(key);
  if (texture) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = style.width; canvas.height = style.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = style.bg; ctx.fillRect(0, 0, style.width, style.height);
    if (style.border) { ctx.strokeStyle = style.border; ctx.lineWidth = Math.max(2, style.height * 0.06); ctx.strokeRect(2, 2, style.width - 4, style.height - 4); }
    ctx.fillStyle = style.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = style.font ?? `bold ${Math.floor(style.height * 0.5)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(text, style.width / 2, style.height / 2 + 2, style.width * 0.94);
  }
  texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  cache.set(key, texture);
  return texture;
}
