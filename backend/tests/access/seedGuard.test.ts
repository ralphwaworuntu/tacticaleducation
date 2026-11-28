import { describe, expect, it } from 'vitest';
import { assertSeedAllowed, SEED_CONFIRMATION } from '../../prisma/seedGuard';

const local = 'mysql://tai_dev_seed:placeholder@127.0.0.1:3316/tactical_education_dev';

describe('seedGuard', () => {
  it('menolak NODE_ENV=production meskipun semua syarat lain terpenuhi', () => {
    expect(() => assertSeedAllowed({ NODE_ENV: 'production', TAI_SEED_CONFIRM: SEED_CONFIRMATION, DATABASE_URL: local })).toThrow('E_SEED_PRODUCTION');
  });
  it('menolak tanpa konfirmasi eksplisit', () => {
    expect(() => assertSeedAllowed({ NODE_ENV: 'development', DATABASE_URL: local })).toThrow('E_SEED_UNCONFIRMED');
    expect(() => assertSeedAllowed({ NODE_ENV: 'development', TAI_SEED_CONFIRM: 'yes', DATABASE_URL: local })).toThrow('E_SEED_UNCONFIRMED');
  });
  it('menolak tanpa target atau target tidak valid', () => {
    expect(() => assertSeedAllowed({ TAI_SEED_CONFIRM: SEED_CONFIRMATION })).toThrow('E_SEED_NO_TARGET');
    expect(() => assertSeedAllowed({ TAI_SEED_CONFIRM: SEED_CONFIRMATION, DATABASE_URL: 'bukan-url' })).toThrow('E_SEED_TARGET_INVALID');
  });
  it('menolak host database bukan loopback (hosting atau LAN)', () => {
    for (const host of ['db.example.com', '10.0.0.5', '192.168.1.9', '203.0.113.7']) {
      expect(() => assertSeedAllowed({ TAI_SEED_CONFIRM: SEED_CONFIRMATION, DATABASE_URL: `mysql://u:p@${host}:3306/tactical` })).toThrow('E_SEED_REMOTE_TARGET');
    }
  });
  it('mengizinkan hanya development + konfirmasi + loopback', () => {
    expect(() => assertSeedAllowed({ NODE_ENV: 'development', TAI_SEED_CONFIRM: SEED_CONFIRMATION, DATABASE_URL: local })).not.toThrow();
    expect(() => assertSeedAllowed({ TAI_SEED_CONFIRM: SEED_CONFIRMATION, DATABASE_URL: 'mysql://u:p@localhost:3306/x' })).not.toThrow();
  });
});
