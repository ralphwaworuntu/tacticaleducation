import { useEffect, useState, useSyncExternalStore } from 'react';
import confetti from 'canvas-confetti';
import { liveAudio } from '../audio';

export function useRemainingMs(deadlineAt: number | null | undefined, getNow: () => number, active = true) {
  const compute = () => (deadlineAt ? Math.max(0, deadlineAt - getNow()) : 0);
  const [remaining, setRemaining] = useState(compute);
  useEffect(() => {
    if (!active || !deadlineAt) return;
    const update = () => setRemaining(Math.max(0, deadlineAt - getNow()));
    const initial = requestAnimationFrame(update);
    const timer = window.setInterval(update, 100);
    return () => { cancelAnimationFrame(initial); window.clearInterval(timer); };
  }, [deadlineAt, active, getNow]);
  return active && deadlineAt ? remaining : 0;
}


export function useAudioPrefs() {
  return useSyncExternalStore(
    (listener) => liveAudio.subscribe(listener),
    () => liveAudio.getSnapshot(),
  );
}


const CONFETTI_COLORS = ['#FFD166', '#2575FC', '#2DD4A7', '#F36FB6', '#8056ED', '#19C6E6', '#FFFFFF'];

export function fireConfetti(options: { enabled: boolean; intensity?: 'big' | 'small' }) {
  if (!options.enabled) return;
  const big = options.intensity !== 'small';
  const colors = CONFETTI_COLORS;
  confetti({ particleCount: big ? 140 : 60, spread: 80, origin: { y: 0.65 }, colors, disableForReducedMotion: true });
  if (big) {
    window.setTimeout(() => confetti({ particleCount: 90, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors, disableForReducedMotion: true }), 250);
    window.setTimeout(() => confetti({ particleCount: 90, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors, disableForReducedMotion: true }), 450);
  }
}
