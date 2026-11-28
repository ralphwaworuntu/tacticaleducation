export type AppRole = 'ADMIN' | 'MEMBER' | 'DIRECTOR' | 'TUTOR';

export function homePathForRole(role: AppRole): string {
  if (role === 'DIRECTOR') return '/direktur';
  if (role === 'TUTOR') return '/tutor';
  return role === 'ADMIN' ? '/admin' : '/app';
}

/**
 * Fungsi Website Management (Admin existing) yang boleh dipakai Tutor sebagai alat kerjanya.
 * Pengelolaan pengguna, keuangan, landing, ranking, reporting dan pengaturan sistem TIDAK termasuk.
 * Daftar yang sama dipakai backend (admin access policy) dan server demo lokal; antarmuka hanyalah lapisan kedua.
 */
export const TUTOR_ADMIN_PREFIXES = [
  '/admin/live-quiz',
  '/admin/materials',
  '/admin/practice',
  '/admin/tryouts',
  '/admin/word-converter',
] as const;

/** Awalan API yang setara untuk fungsi Tutor di atas (Konversi Word memakai /admin/tools). */
export const TUTOR_ADMIN_API_PREFIXES = [
  '/admin/live-quiz', '/admin/materials', '/admin/practice', '/admin/tryouts', '/admin/tools',
] as const;

/** Pengaturan global Live Quiz tetap milik Admin/Direktur. */
const TUTOR_DENY = ['/admin/live-quiz/pengaturan', '/admin/live-quiz/settings'];

const under = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Ruang kerja yang boleh dibuka suatu peran pada rute antarmuka. Otorisasi final tetap di backend. */
export function canAccessPath(role: AppRole, pathname: string): boolean {
  if (under(pathname, '/direktur')) return role === 'DIRECTOR';
  if (under(pathname, '/tutor')) return role === 'TUTOR';
  if (under(pathname, '/app')) return role === 'MEMBER';
  if (under(pathname, '/admin')) {
    if (role === 'ADMIN' || role === 'DIRECTOR') return true;
    return role === 'TUTOR' && !TUTOR_DENY.some(prefix => under(pathname, prefix)) && TUTOR_ADMIN_PREFIXES.some(prefix => under(pathname, prefix));
  }
  return true;
}

/** Peran yang diizinkan memanggil API /api/v1/... (dipakai server demo; backend punya kebijakan setara). */
export function canCallApi(role: AppRole, apiPath: string): boolean {
  if (under(apiPath, '/director')) return role === 'DIRECTOR';
  if (under(apiPath, '/tutor')) return role === 'TUTOR';
  if (under(apiPath, '/admin')) {
    if (role === 'ADMIN' || role === 'DIRECTOR') return true;
    return role === 'TUTOR' && !TUTOR_DENY.some(prefix => under(apiPath, prefix)) && TUTOR_ADMIN_API_PREFIXES.some(prefix => under(apiPath, prefix));
  }
  return true;
}

export const ROLE_LABEL: Record<AppRole, string> = {
  DIRECTOR: 'Direktur', TUTOR: 'Tutor', MEMBER: 'Siswa', ADMIN: 'Administrator',
};
