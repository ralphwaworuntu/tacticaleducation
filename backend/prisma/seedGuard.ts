/**
 * Pengaman seed development. Seed lama memakai upsert yang menulis ulang passwordHash akun contoh,
 * sehingga TIDAK BOLEH berjalan pada database produksi.
 *
 * Pemakaian pada rilis: baris pertama seed.ts (dan seed-premium-member.ts) harus
 *   import { assertSeedAllowed } from './seedGuard'; assertSeedAllowed(process.env);
 * Fungsi ini murni (tanpa I/O) agar dapat diuji tanpa database.
 */
export const SEED_CONFIRMATION = 'DEV_ONLY_FICTIONAL_DATA';

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export function assertSeedAllowed(env: Record<string, string | undefined>): void {
  if (env.NODE_ENV === 'production') throw new Error('E_SEED_PRODUCTION');
  if (env.TAI_SEED_CONFIRM !== SEED_CONFIRMATION) throw new Error('E_SEED_UNCONFIRMED');
  const raw = env.DATABASE_URL;
  if (!raw) throw new Error('E_SEED_NO_TARGET');
  let host: string;
  try {
    host = new URL(raw).hostname;
  } catch {
    throw new Error('E_SEED_TARGET_INVALID');
  }
  if (!LOCAL_HOSTS.has(host)) throw new Error('E_SEED_REMOTE_TARGET');
}
