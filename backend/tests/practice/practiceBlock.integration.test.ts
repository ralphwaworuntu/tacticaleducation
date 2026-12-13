import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { prisma } from '../../src/config/prisma';
import { recordExamViolation, unlockExamBlock } from '../../src/modules/exams/exam-block.service';

it('keeps one practice block and one unlock code for concurrent and retried reports', async () => {
  const tag = randomUUID();
  const user = await prisma.user.create({
    data: { name: 'Test practice block', email: `${tag}@example.test`, passwordHash: 'unused', referralCode: tag },
  });
  // The default practice setting is enabled. Keep the shared test DB settings untouched.
  const settings = vi.spyOn(prisma.siteSetting, 'findMany').mockResolvedValue([]);
  try {
    const report = () => recordExamViolation(user.id, 'PRACTICE', 'Keluar dari layar penuh');
    const records = await Promise.all([report(), report(), report()]);
    const first = records[0]!;
    expect(await report()).toMatchObject({ id: first.id, code: first.code, violationCount: 1 });
    expect(records.every((record) => record?.id === first.id)).toBe(true);
    expect(await prisma.examBlock.count({ where: { userId: user.id } })).toBe(1);
    await unlockExamBlock(user.id, 'PRACTICE', first.code!);
    expect((await report())?.id).not.toBe(first.id);
  } finally {
    settings.mockRestore();
    await prisma.user.delete({ where: { id: user.id } });
  }
});
