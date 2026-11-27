export type AppRole = 'ADMIN' | 'MEMBER' | 'DIRECTOR';

export function homePathForRole(role: AppRole): string {
  if (role === 'DIRECTOR') return '/direktur';
  return role === 'ADMIN' ? '/admin' : '/app';
}
