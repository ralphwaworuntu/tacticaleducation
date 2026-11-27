import type { CanvasTexture } from 'three';
import { canvasTexture } from './shared';

export type LabelStyle = { width: number; height: number; bg: string; fg: string; border?: string; font?: string };

/** Papan nama dari canvas 2D. Tidak memakai font eksternal (CSP lokal memblokir CDN font). */
export function labelTexture(text: string, style: LabelStyle): CanvasTexture {
  return canvasTexture(text + JSON.stringify(style), style.width, style.height, (ctx, w, h) => {
    ctx.fillStyle = style.bg; ctx.fillRect(0, 0, w, h);
    if (style.border) { ctx.strokeStyle = style.border; ctx.lineWidth = Math.max(2, h * 0.06); ctx.strokeRect(2, 2, w - 4, h - 4); }
    ctx.fillStyle = style.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = style.font ?? `bold ${Math.floor(h * 0.5)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(text, w / 2, h / 2 + 2, w * 0.94);
  });
}
