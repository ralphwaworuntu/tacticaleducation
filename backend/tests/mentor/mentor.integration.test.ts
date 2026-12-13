import { afterAll, beforeAll, expect, it } from 'vitest';
import { prisma } from '../../src/config/prisma';
import { comparePassword } from '../../src/utils/password';
import { createApi, createUserWithToken, startHarness, TestClient } from '../live-quiz/helpers/harness';

let server: Awaited<ReturnType<typeof startHarness>>;
let mentor: Awaited<ReturnType<typeof createUserWithToken>>;
let student: typeof mentor;
let admin: typeof mentor;
let api: ReturnType<typeof createApi>;

beforeAll(async () => {
  server = await startHarness();
  mentor = await createUserWithToken('MENTOR', 'mentor');
  student = await createUserWithToken('MEMBER', 'student');
  admin = await createUserWithToken('ADMIN', 'manager');
  api = createApi(server.base, mentor.token);
});

afterAll(async () => {
  await server.close();
  await prisma.user.deleteMany({ where: { id: { in: [mentor.user.id, student.user.id, admin.user.id] } } });
});

it('shows students and their active codes, resets only student passwords', async () => {
  const students = (await api('GET', '/mentor/students')).json.data;
  expect(students).toContainEqual({ id: student.user.id, email: student.user.email, name: student.user.name });
  expect(students.map((row: { id: string }) => row.id)).not.toContain(admin.user.id);
  await prisma.examBlock.create({ data: { userId: student.user.id, type: 'PRACTICE', expiresAt: new Date(Date.now() + 86400000), code: '123456' } });
  expect((await api('GET', '/mentor/blocks')).json.data).toContainEqual(expect.objectContaining({ code: '123456', user: expect.objectContaining({ id: student.user.id }) }));
  for (const id of [mentor.user.id, admin.user.id]) {
    expect((await api('POST', `/mentor/students/${id}/reset-password`)).status).toBe(404);
  }
  const reset = await api('POST', `/mentor/students/${student.user.id}/reset-password`);
  expect(reset.status).toBe(200);
  const account = await prisma.user.findUniqueOrThrow({ where: { id: student.user.id } });
  expect(await comparePassword(reset.json.data.tempPassword, account.passwordHash)).toBe(true);
});

it('keeps all repeated results within the selected period', async () => {
  const startedAt = new Date('2025-01-05T12:00:00Z');
  await prisma.cermatAttempt.createMany({ data: [40, 65, 90].map((averageScore, index) => ({
    userId: student.user.id, startedAt: index === 2 ? new Date('2025-01-06T12:00:00Z') : startedAt,
    finishedAt: index === 2 ? new Date('2025-01-06T12:01:00Z') : startedAt,
    averageScore, mode: 'IMAGE', totalSessions: 1, questionCount: 10, durationSeconds: 60, breakSeconds: 0,
  })) });
  try {
    const ranking = await api('GET', '/mentor/ranking?startDate=2025-01-05T00:00:00Z&endDate=2025-01-05T23:59:59Z');
    expect(ranking.status).toBe(200);
    expect(ranking.json.data.cermat.filter((row: { userId: string }) => row.userId === student.user.id)).toHaveLength(2);
    const dates = 'startDate=2025-01-05T00:00:00Z&endDate=2025-01-05T23:59:59Z';
    const adminApi = createApi(server.base, admin.token);
    for (const [portal, request] of [['mentor', api], ['admin', adminApi]] as const) {
      for (const activity of ['practice', 'tryout', 'cermat']) {
        const filtered = await request('GET', `/${portal}/ranking?${dates}&activity=${activity}`);
        expect(filtered.status).toBe(200);
        const studentSummary = filtered.json.data.summary.find((item: { user: { id: string } }) => item.user.id === student.user.id);
        if (activity === 'cermat') {
          expect(studentSummary).toMatchObject({ cermatCount: 2, overallAvg: 52.5 });
        } else {
          expect(studentSummary).toBeUndefined();
          expect(filtered.json.data.cermat).toEqual([]);
        }
      }
    }
    const csv = await adminApi('GET', `/admin/ranking/export?${dates}&activity=cermat`);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('cermatAvg');
    expect(csv.text).toContain(student.user.email);
    expect(csv.text).not.toContain('practiceAvg');
  } finally {
    await prisma.cermatAttempt.deleteMany({ where: { userId: student.user.id } });
  }
});

it('allows the mentor to start and host a quiz and keeps other management functions exclusive to admins', async () => {
  const quiz = await prisma.quiz.create({ data: { title: 'Mentor quiz', settings: {}, createdById: admin.user.id,
    questions: { create: { order: 0, prompt: '2 + 2?', options: { create: [{ order: 0, label: '4', isCorrect: true }, { order: 1, label: '5' }] } } },
  } });
  try {
    expect((await api('GET', `/mentor/live-quiz/quizzes/${quiz.id}/settings`)).json.data).toEqual({ settings: {} });
    const session = await api('POST', '/mentor/live-quiz/sessions', { quizId: quiz.id });
    expect(session.status).toBe(201);
    const id = session.json.data.id;
    expect((await api('GET', `/mentor/live-quiz/sessions/${id}`)).json.data.hostId).toBe(mentor.user.id);
    const other = await createApi(server.base, admin.token)('POST', '/admin/live-quiz/sessions', { quizId: quiz.id });
    expect((await api('GET', `/mentor/live-quiz/sessions/${other.json.data.id}`)).status).toBe(403);
    const host = new TestClient(server.base, { role: 'host', sessionId: id, token: mentor.token });
    try {
      await host.connect();
      expect((await host.emitAck('host_action', { type: 'lock', locked: true })).ok).toBe(true);
      expect((await host.emitAck('host_action', { type: 'cancel' })).ok).toBe(true);
    } finally { host.close(); }
    expect((await api('GET', '/admin/users')).status).toBe(403);
    expect((await api('POST', '/admin/live-quiz/quizzes', {})).status).toBe(403);
    expect((await api('POST', '/mentor/live-quiz/quizzes', {})).status).toBe(404);
    expect((await createApi(server.base, student.token)('GET', '/mentor/blocks')).status).toBe(403);
  } finally {
    await prisma.liveSession.deleteMany({ where: { quizId: quiz.id } });
    await prisma.quiz.delete({ where: { id: quiz.id } });
  }
});

it('shares fullscreen settings with admin and limits mentor writes to those settings', async () => {
  const path = '/mentor/exam-block-config';
  const adminApi = createApi(server.base, admin.token);
  const adminPath = '/admin/site/exam-block-config';
  const initial = await adminApi('GET', adminPath);
  expect(initial.status).toBe(200);
  expect((await api('GET', path)).json.data).toEqual(initial.json.data);
  const changed = {
    practiceEnabled: !initial.json.data.practiceEnabled,
    tryoutEnabled: !initial.json.data.tryoutEnabled,
    examEnabled: !initial.json.data.examEnabled,
    cermatEnabled: !initial.json.data.cermatEnabled,
  };
  try {
    expect((await api('PUT', path, changed)).status).toBe(200);
    expect((await adminApi('GET', adminPath)).json.data).toEqual(changed);
    expect((await api('GET', path)).json.data).toEqual(changed);
    expect((await createApi(server.base, student.token)('PUT', path, initial.json.data)).status).toBe(403);
    expect((await api('PUT', '/admin/site/exam-control', {})).status).toBe(403);
  } finally {
    expect((await adminApi('PUT', adminPath, initial.json.data)).status).toBe(200);
  }
});
