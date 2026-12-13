import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { prisma } from '../../src/config/prisma';
import { ensureExamAccess, examBlockExpiry, expireExamBlocks, recordExamViolation, regenerateExamBlockCode } from '../../src/modules/exams/exam-block.service';

it.each([
  ['2026-12-12T10:04:51.000Z', '2027-01-12T10:04:51.000Z'],
  ['2026-01-30T18:00:00.000Z', '2026-02-27T18:00:00.000Z'],
  ['2024-01-31T10:00:00.000Z', '2024-02-29T10:00:00.000Z'],
])('expires one WIB calendar month after %s', (start, expected) => {
  expect(examBlockExpiry(new Date(start)).toISOString()).toBe(expected);
});

it('retires the old code on access and preserves independent and subsequent blocks', async () => {
  const tag = randomUUID();
  const user = await prisma.user.create({ data: { name: 'Expiry test', email: tag + '@example.test', referralCode: tag, passwordHash: 'unused' } });
  const settings = vi.spyOn(prisma.siteSetting, 'findMany').mockResolvedValue([]);
  try {
    const old = await recordExamViolation(user.id, 'PRACTICE');
    const other = await recordExamViolation(user.id, 'TRYOUT');
    await regenerateExamBlockCode(other!.id);
    expect((await prisma.examBlock.findUniqueOrThrow({ where: { id: other!.id } })).expiresAt).toEqual(other!.expiresAt);
    const past = new Date(Date.now() - 5000);
    await prisma.examBlock.update({ where: { id: old!.id }, data: { expiresAt: past } });
    await ensureExamAccess(user.id, 'PRACTICE');
    expect(await prisma.examBlock.findUnique({ where: { id: old!.id } })).toMatchObject({ code: null, resolution: 'AUTO', resolvedAt: past });
    await expect(ensureExamAccess(user.id, 'TRYOUT')).rejects.toThrow();
    const fresh = await recordExamViolation(user.id, 'PRACTICE');
    expect(fresh!.id).not.toBe(old!.id);
    await expireExamBlocks(user.id);
    await expect(ensureExamAccess(user.id, 'PRACTICE')).rejects.toThrow();
  } finally {
    settings.mockRestore();
    await prisma.user.delete({ where: { id: user.id } });
  }
});
