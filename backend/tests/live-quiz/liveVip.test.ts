import { describe, expect, it } from 'vitest';
import { VIP_COOLDOWN_MS, decideVipCrown } from '../../src/modules/live-quiz/liveReactions.js';

describe('decideVipCrown', () => {
  const now = 1_000_000;

  it('menolak di luar leaderboard', () => {
    const result = decideVipCrown({ phase: 'QUESTION_ACTIVE', rank: 1, now });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('phase_not_allowed');
  });

  it('menolak peserta yang bukan rank 1', () => {
    const result = decideVipCrown({ phase: 'LEADERBOARD', rank: 2, now });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('not_rank_one');
  });

  it('mengizinkan setiap peserta yang berbagi rank 1', () => {
    expect(decideVipCrown({ phase: 'LEADERBOARD', rank: 1, now }).ok).toBe(true);
  });

  it('menolak pengiriman ulang sebelum 30 detik', () => {
    const result = decideVipCrown({ phase: 'LEADERBOARD', rank: 1, lastAt: now - 10_000, now });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('cooldown');
      expect(result.retryAfterMs).toBe(VIP_COOLDOWN_MS - 10_000);
    }
  });

  it('mengizinkan lagi setelah cooldown', () => {
    expect(decideVipCrown({ phase: 'LEADERBOARD', rank: 1, lastAt: now - VIP_COOLDOWN_MS, now }).ok).toBe(true);
  });
});
