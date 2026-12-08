/* eslint-disable react-refresh/only-export-components -- this module intentionally exports a hook and related UI. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Crown } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { AckResult } from '../useLiveSession';

export type VipCrownPayload = { playerId: string; name: string; at: number };

const VISIBLE_MS = 2600;

/** Tampilkan mahkota sekali per event. Hilang jika leaderboard ditutup. */
export function useVipCrown(status: string | null) {
  const [event, setEvent] = useState<VipCrownPayload | null>(null);
  const seen = useRef(new Set<string>());

  const show = useCallback((payload: VipCrownPayload) => {
    if (status !== 'LEADERBOARD') return false;
    const key = `${payload.playerId}:${payload.at}`;
    if (seen.current.has(key)) return false;
    seen.current.add(key);
    setEvent(payload);
    return true;
  }, [status]);

  useEffect(() => {
    if (status === 'LEADERBOARD') return undefined;
    const frame = window.requestAnimationFrame(() => setEvent(null));
    return () => window.cancelAnimationFrame(frame);
  }, [status]);

  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => setEvent((current) => (current === event ? null : current)), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [event]);

  return { event: status === 'LEADERBOARD' ? event : null, show };
}

export function VipCrownOverlay({ event, reduced }: { event: VipCrownPayload | null; reduced: boolean }) {
  if (!event) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center px-6" role="status" aria-live="polite">
      <div className={cn('lq-crown-burst flex flex-col items-center text-center text-white', reduced && 'lq-crown-still')}>
        <Crown className="lq-crown-icon h-28 w-28 text-amber-300 sm:h-36 sm:w-36" fill="currentColor" aria-hidden />
        <p className="mt-2 text-xs font-black uppercase tracking-[0.35em] text-amber-200">Rank #1</p>
        <p className="mt-1 max-w-[18rem] truncate text-3xl font-black drop-shadow sm:text-4xl">{event.name}</p>
        <p className="mt-1 text-sm font-black tracking-wide text-amber-100">KING OF THE QUIZ!</p>
      </div>
    </div>
  );
}

/** Pembuka singkat, sekali per sesi, hanya di lobby. Tidak menutup form atau kontrol. */
export function LiveIntro({ sessionId, active }: { sessionId: string; active: boolean }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!active || !sessionId) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const key = `tactical-lq-intro:${sessionId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    let timer = 0;
    const frame = window.requestAnimationFrame(() => {
      setShow(true);
      timer = window.setTimeout(() => setShow(false), 1500);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [active, sessionId]);

  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/35">
      <div className="lq-crown-burst text-center text-white">
        <img src="/Logo_tactical.png" alt="" className="mx-auto h-16 w-16 rounded-2xl bg-white object-contain p-1.5" />
        <p className="mt-3 text-2xl font-black tracking-wide">TACTICAL EDUKASI</p>
        <p className="mt-1 text-xs font-black uppercase tracking-[0.32em] text-amber-300">Live Quiz</p>
      </div>
    </div>
  );
}

export function VipCrownButton({
  send,
  onSent,
}: {
  send: () => Promise<AckResult>;
  onSent?: () => void;
}) {
  const [wait, setWait] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const sending = useRef(false);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setInterval(() => setWait((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [wait]);

  const press = async () => {
    if (sending.current || wait > 0) return;
    sending.current = true;
    const result = await send();
    sending.current = false;
    if (result.ok) {
      onSent?.();
      setWait(30);
      setNote(null);
      return;
    }
    const seconds = Math.ceil((result.retryAfterMs ?? 0) / 1000);
    if (seconds > 0) setWait(seconds);
    setNote(result.code === 'not_rank_one' ? 'Mahkota pindah ke pemimpin baru.' : result.code === 'phase_not_allowed' ? 'Mahkota hanya saat leaderboard.' : 'Mahkota belum terkirim.');
  };

  return (
    <button type="button" onClick={() => void press()} disabled={wait > 0} className="lq-btn lq-btn-gold h-12 w-full gap-2 text-base disabled:opacity-60">
      <Crown className="h-5 w-5" fill="currentColor" />
      {wait > 0 ? `MAHKOTA · ${wait}` : 'MAHKOTA VIP'}
      {note ? <span className="sr-only">{note}</span> : null}
    </button>
  );
}
