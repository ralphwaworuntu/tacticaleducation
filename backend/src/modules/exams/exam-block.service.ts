import { ExamBlockType, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { HttpError } from '../../middlewares/errorHandler';

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

const examBlockConfigKeys = {
  practice: 'exam_block_practice_enabled',
  tryout: 'exam_block_tryout_enabled',
  exam: 'exam_block_exam_enabled',
  cermat: 'exam_block_cermat_enabled',
} as const;

export type ExamBlockConfig = {
  practiceEnabled: boolean;
  tryoutEnabled: boolean;
  examEnabled: boolean;
  cermatEnabled: boolean;
};

export type ExamBlockContext = 'STANDARD' | 'UJIAN';

function getBooleanSetting(map: Record<string, string>, key: string, fallback: boolean) {
  if (!(key in map)) return fallback;
  return map[key] === 'true';
}

export async function getExamBlockConfig(): Promise<ExamBlockConfig> {
  const settings = await prisma.siteSetting.findMany({
    where: { key: { in: Object.values(examBlockConfigKeys) } },
  });
  const map = settings.reduce<Record<string, string>>((acc, setting) => {
    acc[setting.key] = setting.value;
    return acc;
  }, {});
  return {
    practiceEnabled: getBooleanSetting(map, examBlockConfigKeys.practice, true),
    tryoutEnabled: getBooleanSetting(map, examBlockConfigKeys.tryout, true),
    examEnabled: getBooleanSetting(map, examBlockConfigKeys.exam, true),
    cermatEnabled: getBooleanSetting(map, examBlockConfigKeys.cermat, true),
  };
}

export async function updateExamBlockConfig(input: ExamBlockConfig): Promise<ExamBlockConfig> {
  await prisma.$transaction([
    prisma.siteSetting.upsert({
      where: { key: examBlockConfigKeys.practice },
      update: { value: String(input.practiceEnabled) },
      create: { key: examBlockConfigKeys.practice, value: String(input.practiceEnabled) },
    }),
    prisma.siteSetting.upsert({
      where: { key: examBlockConfigKeys.tryout },
      update: { value: String(input.tryoutEnabled) },
      create: { key: examBlockConfigKeys.tryout, value: String(input.tryoutEnabled) },
    }),
    prisma.siteSetting.upsert({
      where: { key: examBlockConfigKeys.exam },
      update: { value: String(input.examEnabled) },
      create: { key: examBlockConfigKeys.exam, value: String(input.examEnabled) },
    }),
    prisma.siteSetting.upsert({
      where: { key: examBlockConfigKeys.cermat },
      update: { value: String(input.cermatEnabled) },
      create: { key: examBlockConfigKeys.cermat, value: String(input.cermatEnabled) },
    }),
  ]);
  return getExamBlockConfig();
}

function isExamBlockEnabled(config: ExamBlockConfig, type: ExamBlockType, context: ExamBlockContext) {
  if (context === 'UJIAN') {
    return config.examEnabled;
  }
  if (type === ExamBlockType.PRACTICE) return config.practiceEnabled;
  if (type === ExamBlockType.CERMAT) return config.cermatEnabled;
  return config.tryoutEnabled;
}

// Compare calendar dates in WIB, while persisting UTC timestamps.
export function examBlockExpiry(start: Date) {
  const offset = 7 * 60 * 60 * 1000;
  const local = new Date(start.getTime() + offset);
  const day = local.getUTCDate();
  local.setUTCMonth(local.getUTCMonth() + 2, 0);
  local.setUTCDate(Math.min(day, local.getUTCDate()));
  return new Date(local.getTime() - offset);
}

export function expireExamBlocks(userId?: string, db: Prisma.TransactionClient = prisma) {
  return db.$executeRaw`UPDATE ExamBlock SET resolvedAt = expiresAt, code = NULL, resolution = 'AUTO'
    WHERE resolvedAt IS NULL AND expiresAt <= UTC_TIMESTAMP(3)
    ${userId ? Prisma.sql`AND userId = ${userId}` : Prisma.empty}`;
}

export async function ensureExamAccess(userId: string, type: ExamBlockType, context: ExamBlockContext = 'STANDARD') {
  const config = await getExamBlockConfig();
  if (!isExamBlockEnabled(config, type, context)) {
    return;
  }
  await expireExamBlocks(userId);
  const activeBlock = await prisma.examBlock.findFirst({ where: { userId, type, resolvedAt: null } });
  if (activeBlock) {
    throw new HttpError('Akses ujian sedang diblokir. Hubungi admin untuk kode buka blokir.', 423);
  }
}

export async function recordExamViolation(
  userId: string,
  type: ExamBlockType,
  reason?: string,
  context: ExamBlockContext = 'STANDARD',
) {
  const config = await getExamBlockConfig();
  if (!isExamBlockEnabled(config, type, context)) {
    return null;
  }
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM User WHERE id = ${userId} FOR UPDATE`;
    await expireExamBlocks(userId, tx);
    const existing = await tx.examBlock.findFirst({ where: { userId, type, resolvedAt: null } });
    if (existing) {
      if (context === 'STANDARD' && type === ExamBlockType.PRACTICE) return existing;
      return tx.examBlock.update({
        where: { id: existing.id, resolvedAt: null },
        data: { violationCount: { increment: 1 }, code: generateCode(), reason: reason ?? existing.reason },
      });
    }
    const blockedAt = new Date();
    return tx.examBlock.create({
      data: { userId, type, reason: reason ?? null, code: generateCode(), blockedAt, expiresAt: examBlockExpiry(blockedAt) },
    });
  });
}

export async function listUserExamBlocks(userId: string, context: ExamBlockContext = 'STANDARD') {
  const config = await getExamBlockConfig();
  if (context === 'UJIAN' && !config.examEnabled) {
    return [];
  }
  const enabledTypes =
    context === 'UJIAN'
      ? [ExamBlockType.PRACTICE, ExamBlockType.TRYOUT]
      : [
          ...(config.practiceEnabled ? [ExamBlockType.PRACTICE] : []),
          ...(config.tryoutEnabled ? [ExamBlockType.TRYOUT] : []),
          ...(config.cermatEnabled ? [ExamBlockType.CERMAT] : []),
        ];
  if (enabledTypes.length === 0) {
    return [];
  }
  await expireExamBlocks(userId);
  return prisma.examBlock.findMany({
    where: { userId, resolvedAt: null, type: { in: enabledTypes } },
    orderBy: { blockedAt: 'desc' },
    select: {
      id: true,
      type: true,
      reason: true,
      blockedAt: true,
      expiresAt: true,
      violationCount: true,
    },
  });
}

export async function unlockExamBlock(userId: string, type: ExamBlockType, code: string) {
  await expireExamBlocks(userId);
  const block = await prisma.examBlock.findFirst({ where: { userId, type, resolvedAt: null } });
  if (!block) throw new HttpError('Tidak ada blokir aktif untuk ujian ini.', 404);
  const updated = await prisma.examBlock.updateMany({
    where: { id: block.id, code, resolvedAt: null, expiresAt: { gt: new Date() } },
    data: { resolvedAt: new Date(), code: null, resolution: 'CODE' },
  });
  if (!updated.count) throw new HttpError('Kode buka blokir salah atau sudah tidak aktif.', 400);
}

export async function regenerateExamBlockCode(blockId: string) {
  const updated = await prisma.examBlock.updateMany({
    where: { id: blockId, resolvedAt: null, expiresAt: { gt: new Date() } },
    data: { code: generateCode() },
  });
  if (!updated.count) throw new HttpError('Blokir ujian tidak ditemukan atau sudah selesai.', 404);
}
