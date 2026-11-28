// Kebijakan akses antar-portal (murni, tanpa impor). Backend adalah penentu akhir; menu yang disembunyikan
// di antarmuka hanya lapisan kedua. Daftar ini disamakan dengan frontend/src/lib/roles.ts.

export type AppRole = 'ADMIN' | 'MEMBER' | 'DIRECTOR' | 'TUTOR';

/** Awalan di bawah /admin (setelah titik pasang) yang boleh dipakai Tutor sebagai alat kerja. */
export const TUTOR_ADMIN_PREFIXES = ['/materials', '/practice', '/tryouts', '/tools'] as const;
/** Pengaturan global Live Quiz tetap milik Admin/Direktur. */
const TUTOR_LIVE_QUIZ_DENY = ['/settings'] as const;

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** Admin existing dan Direktur: seluruh Website Management. Tutor: hanya fungsi akademik di atas. */
export function canUseAdminArea(role: string | undefined, subPath: string): boolean {
  if (role === 'ADMIN' || role === 'DIRECTOR') return true;
  if (role === 'TUTOR') return TUTOR_ADMIN_PREFIXES.some(prefix => under(subPath, prefix));
  return false;
}

/** Live Quiz (dipasang di /admin/live-quiz): Tutor boleh mengelola kuis sendiri, bukan pengaturan global. */
export function canUseLiveQuizAdmin(role: string | undefined, subPath: string): boolean {
  if (role === 'ADMIN' || role === 'DIRECTOR') return true;
  if (role === 'TUTOR') return !TUTOR_LIVE_QUIZ_DENY.some(prefix => under(subPath, prefix));
  return false;
}
