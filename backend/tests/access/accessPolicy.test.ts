import { describe, expect, it } from 'vitest';
import { canUseAdminArea, canUseLiveQuizAdmin } from '../../src/modules/access/access.policy';
import { TUTOR_NOTICE, buildTutorPortal } from '../../src/modules/tutor/tutor.catalog';

describe('kebijakan akses Website Management', () => {
  const everything = ['/overview', '/users', '/users/1/role', '/commerce', '/packages', '/transactions', '/landing',
    '/reporting/summary', '/ranking', '/materials', '/tryouts', '/practice/sets', '/tools/convert-word-to-csv', '/monitoring/system-metrics'];

  it('ADMIN existing dan DIRECTOR dapat membuka seluruh fungsi admin', () => {
    for (const role of ['ADMIN', 'DIRECTOR']) {
      for (const path of everything) expect(canUseAdminArea(role, path), `${role} ${path}`).toBe(true);
    }
  });

  it('TUTOR hanya fungsi akademik; pengguna, keuangan, landing dan sistem ditolak', () => {
    for (const path of ['/materials', '/materials/export', '/tryouts', '/tryouts/categories', '/practice/sets', '/tools/convert-word-to-csv']) {
      expect(canUseAdminArea('TUTOR', path), path).toBe(true);
    }
    for (const path of ['/overview', '/users', '/users/1/impersonate', '/commerce', '/packages', '/transactions', '/payment-setting',
      '/landing', '/reporting/summary', '/ranking', '/monitoring/users', '/monitoring/system-metrics', '/site/contact-config', '/materialsX']) {
      expect(canUseAdminArea('TUTOR', path), path).toBe(false);
    }
  });

  it('MEMBER dan peran tak dikenal ditolak (deny by default)', () => {
    for (const role of ['MEMBER', undefined, '', 'SUPERUSER']) {
      expect(canUseAdminArea(role, '/materials')).toBe(false);
      expect(canUseLiveQuizAdmin(role, '/quizzes')).toBe(false);
    }
  });

  it('Live Quiz: TUTOR boleh mengelola kuis tetapi bukan pengaturan global', () => {
    expect(canUseLiveQuizAdmin('TUTOR', '/quizzes')).toBe(true);
    expect(canUseLiveQuizAdmin('TUTOR', '/sessions')).toBe(true);
    expect(canUseLiveQuizAdmin('TUTOR', '/settings')).toBe(false);
    expect(canUseLiveQuizAdmin('ADMIN', '/settings')).toBe(true);
    expect(canUseLiveQuizAdmin('DIRECTOR', '/settings')).toBe(true);
  });
});

describe('data contoh Portal Tutor', () => {
  it('berlabel SIMULASI dan memakai identitas fiktif', () => {
    const portal = buildTutorPortal(new Date('2026-11-28T00:00:00Z'));
    expect(portal.simulated).toBe(true);
    expect(portal.notice).toBe(TUTOR_NOTICE);
    expect(TUTOR_NOTICE).toContain('SIMULASI');
    expect(portal.students.every(student => student.name.startsWith('Siswa Contoh'))).toBe(true);
    expect(portal.students.length).toBeGreaterThanOrEqual(8);
    expect(portal.sessions.some(session => session.status === 'BERLANGSUNG')).toBe(true);
    for (const [sessionId, marks] of Object.entries(portal.attendance)) {
      expect(portal.sessions.some(session => session.id === sessionId)).toBe(true);
      for (const studentId of Object.keys(marks)) expect(portal.students.some(student => student.id === studentId)).toBe(true);
    }
  });
});
