import { useEffect, useState } from 'react';
import type { QualityId } from './officeConfig';

export type ViewMode = QualityId | '2d';
const STORAGE_KEY = 'tai-office-view-mode';

export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Pilihan awal: HP = Ringan, iPad/layar sentuh = Seimbang, PC = Tinggi. */
export function autoMode(): ViewMode {
  if (!detectWebGL()) return '2d';
  const stored = (() => { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } })();
  if (stored === 'high' || stored === 'balanced' || stored === 'lite' || stored === '2d') return stored;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (window.innerWidth < 640) return 'lite';
  if (coarse || window.innerWidth < 1100 || (navigator.hardwareConcurrency ?? 8) <= 4) return 'balanced';
  return 'high';
}

export function rememberMode(mode: ViewMode) {
  try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* penyimpanan tidak tersedia */ }
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listener = () => setReduced(query.matches);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);
  return reduced;
}

/** Render 3D dijeda saat tab tersembunyi. */
export function usePageHidden(): boolean {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const listener = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', listener);
    return () => document.removeEventListener('visibilitychange', listener);
  }, []);
  return hidden;
}

export function sinceLabel(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (seconds < 60) return `${seconds} dtk lalu`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} mnt lalu` : `${Math.round(minutes / 60)} jam lalu`;
}
