import type { CanvasTexture } from 'three';
import type { Appearance } from './officeConfig';
import { canvasTexture } from './shared';

export type Expression = 'neutral' | 'smile' | 'concern';

/** Tutup bola di wajah (phi 1.9 rad, theta 0.85-2.3). Fitur digambar pada kanvas 256px; transparan di luar wajah. */
export const FACE_CAP = { phiStart: Math.PI / 2 - 0.95, phiLength: 1.9, thetaStart: 0.85, thetaLength: 1.45 };

export function expressionFor(status: string): Expression {
  if (status === 'Selesai' || status === 'Menerima tugas' || status === 'Berkoordinasi' || status === 'Melakukan rapat') return 'smile';
  if (status === 'Terkendala' || status === 'Anggaran terbatas' || status === 'Menunggu antrean') return 'concern';
  return 'neutral';
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function faceTexture(code: string, look: Appearance, expr: Expression): CanvasTexture {
  const f = look.face;
  return canvasTexture(`face:${code}:${expr}`, 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const female = look.gender === 'f';
    const eyeY = 123; const eyeDX = 52;

    // Pipi dan bayangan ringan
    for (const sx of [-1, 1]) {
      const g = ctx.createRadialGradient(w / 2 + sx * 62, 158, 2, w / 2 + sx * 62, 158, 38);
      g.addColorStop(0, female ? 'rgba(225,95,105,0.20)' : 'rgba(200,100,90,0.10)'); g.addColorStop(1, 'rgba(225,95,105,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    // Rongga mata
    for (const sx of [-1, 1]) {
      const g = ctx.createRadialGradient(w / 2 + sx * eyeDX, eyeY - 2, 2, w / 2 + sx * eyeDX, eyeY - 2, 34);
      g.addColorStop(0, 'rgba(70,35,20,0.16)'); g.addColorStop(1, 'rgba(70,35,20,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }

    if (f.freckles) {
      ctx.fillStyle = 'rgba(120,70,40,0.35)';
      for (let i = 0; i < 26; i += 1) { const sx = i % 2 ? 1 : -1; ctx.fillRect(w / 2 + sx * (40 + ((i * 17) % 38)), 148 + ((i * 11) % 22), 2, 2); }
    }

    // Mata
    for (const sx of [-1, 1]) {
      const cx = w / 2 + sx * eyeDX; const rx = 19 * f.eyeSize; const ry = (female ? 11 : 9.5) * f.eyeSize;
      ctx.fillStyle = '#f7f4ef'; ellipse(ctx, cx, eyeY, rx, ry); ctx.fill();
      ctx.save(); ellipse(ctx, cx, eyeY, rx, ry); ctx.clip();
      ctx.fillStyle = f.eye; ellipse(ctx, cx + sx * -1.5, eyeY + 0.5, ry * 0.92, ry * 0.92); ctx.fill();
      ctx.fillStyle = '#05070a'; ellipse(ctx, cx + sx * -1.5, eyeY + 0.5, ry * 0.45, ry * 0.45); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ellipse(ctx, cx + sx * -1.5 - 2.5, eyeY - 3, 2.2, 2.2); ctx.fill();
      ctx.fillStyle = 'rgba(60,30,20,0.28)'; ctx.fillRect(cx - rx, eyeY - ry, rx * 2, ry * 0.55); ctx.restore();
      ctx.strokeStyle = female ? '#120c0a' : '#2a1a12'; ctx.lineWidth = female ? 3.2 : 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(cx, eyeY, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(80,40,30,0.55)'; ctx.beginPath(); ctx.ellipse(cx, eyeY, rx * 0.95, ry, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
      if (female) { ctx.lineWidth = 2; ctx.strokeStyle = '#120c0a'; ctx.beginPath(); ctx.moveTo(cx + sx * rx, eyeY - 1); ctx.lineTo(cx + sx * (rx + 5), eyeY - 5); ctx.stroke(); }
      // Alis
      const lift = expr === 'concern' ? 4 : expr === 'smile' ? -1 : 0;
      ctx.strokeStyle = look.hair === '#161616' || look.hair === '#101010' ? '#0d0d0d' : look.hair; ctx.lineCap = 'round'; ctx.lineWidth = 5 * f.brow;
      ctx.beginPath();
      ctx.moveTo(cx - sx * 22, eyeY - 22 + lift * (sx === -1 ? 1 : 1) * -0.5);
      ctx.quadraticCurveTo(cx, eyeY - 31 - lift, cx + sx * 24, eyeY - 21 + lift);
      ctx.stroke();
    }

    // Hidung
    ctx.strokeStyle = 'rgba(95,50,30,0.30)'; ctx.lineWidth = 3 * f.nose; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w / 2 - 3, 132); ctx.quadraticCurveTo(w / 2 - 7 * f.nose, 158, w / 2 - 11 * f.nose, 170); ctx.stroke();
    const tip = ctx.createRadialGradient(w / 2, 168, 1, w / 2, 168, 15 * f.nose);
    tip.addColorStop(0, 'rgba(255,225,200,0.28)'); tip.addColorStop(1, 'rgba(255,225,200,0)'); ctx.fillStyle = tip; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(60,25,15,0.55)';
    for (const sx of [-1, 1]) { ellipse(ctx, w / 2 + sx * 8 * f.nose, 177, 3.2 * f.nose, 2.1); ctx.fill(); }

    // Kumis / janggut tipis
    if (f.stubble) {
      ctx.fillStyle = 'rgba(20,12,8,0.34)';
      for (let i = 0; i < 700; i += 1) {
        const px = w / 2 + (((i * 73) % 150) - 75); const py = 180 + ((i * 41) % 76);
        const dx = (px - w / 2) / 82; const dy = (py - 215) / 46;
        if (dx * dx + dy * dy < 1 && !(Math.abs(px - w / 2) < 22 && py > 196 && py < 214)) ctx.fillRect(px, py, 1.6, 1.6);
      }
      ctx.fillStyle = 'rgba(20,12,8,0.5)'; ctx.beginPath(); ctx.moveTo(w / 2 - 34, 189); ctx.quadraticCurveTo(w / 2, 181, w / 2 + 34, 189); ctx.quadraticCurveTo(w / 2, 195, w / 2 - 34, 189); ctx.fill();
    }

    // Mulut
    const my = 208; const mw = expr === 'smile' ? 32 : 26;
    const curve = expr === 'smile' ? 9 : expr === 'concern' ? -5 : 1;
    ctx.fillStyle = f.lip;
    ctx.beginPath(); ctx.moveTo(w / 2 - mw, my - curve * 0.4);
    ctx.quadraticCurveTo(w / 2 - mw * 0.3, my - 7 - curve * 0.2, w / 2, my - 5); ctx.quadraticCurveTo(w / 2 + mw * 0.3, my - 7 - curve * 0.2, w / 2 + mw, my - curve * 0.4);
    ctx.quadraticCurveTo(w / 2, my + 2 + curve, w / 2 - mw, my - curve * 0.4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w / 2 - mw, my - curve * 0.4);
    ctx.quadraticCurveTo(w / 2, my + 14 + curve * 0.6, w / 2 + mw, my - curve * 0.4); ctx.quadraticCurveTo(w / 2, my + 3 + curve, w / 2 - mw, my - curve * 0.4); ctx.fill();
    if (expr === 'smile') { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(w / 2 - mw * 0.7, my - 1); ctx.quadraticCurveTo(w / 2, my + 8, w / 2 + mw * 0.7, my - 1); ctx.quadraticCurveTo(w / 2, my + 3, w / 2 - mw * 0.7, my - 1); ctx.fill(); }
    ctx.strokeStyle = 'rgba(70,25,20,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(w / 2 - mw, my - curve * 0.4); ctx.quadraticCurveTo(w / 2, my + 2 + curve, w / 2 + mw, my - curve * 0.4); ctx.stroke();

    // Kacamata
    if (f.glasses) {
      ctx.strokeStyle = f.glasses === 'round' ? '#c9a24a' : '#171c28'; ctx.lineWidth = 3.4;
      for (const sx of [-1, 1]) {
        const cx = w / 2 + sx * eyeDX;
        if (f.glasses === 'round') { ellipse(ctx, cx, eyeY, 27, 25); ctx.stroke(); } else { ctx.strokeRect(cx - 28, eyeY - 18, 56, 36); }
        ctx.fillStyle = 'rgba(190,225,255,0.10)'; if (f.glasses === 'round') { ellipse(ctx, cx, eyeY, 26, 24); ctx.fill(); } else { ctx.fillRect(cx - 27, eyeY - 17, 54, 34); }
      }
      ctx.beginPath(); ctx.moveTo(w / 2 - 25, eyeY - 4); ctx.quadraticCurveTo(w / 2, eyeY - 12, w / 2 + 25, eyeY - 4); ctx.stroke();
    }

    // Tepi memudar agar menyatu dengan kulit
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createRadialGradient(w / 2, h * 0.52, h * 0.22, w / 2, h * 0.52, h * 0.5);
    mask.addColorStop(0, 'rgba(0,0,0,1)'); mask.addColorStop(0.85, 'rgba(0,0,0,1)'); mask.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mask; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }, { anisotropy: 8 });
}
