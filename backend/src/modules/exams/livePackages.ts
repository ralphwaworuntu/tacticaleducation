import type { Prisma } from '@prisma/client';
import { prisma } from "../../config/prisma";
import { HttpError } from "../../middlewares/errorHandler";

export async function requireRegular(id: string) {
  if ((await prisma.examLivePackage.findUnique({ where: { id } }))?.enabled)
    throw new HttpError(
      "Paket khusus Tactical Exam Live. Ajukan ikut ujian melalui menu Tactical Exam Live.",
      403,
    );
}

export async function liveIds(kind: "practice" | "tryout") {
  const prefix = kind + ":";
  const flags = await prisma.examLivePackage.findMany({
    where: { enabled: true, id: { startsWith: prefix } },
  });
  return flags.map((f) => f.id.slice(prefix.length));
}

export async function setLivePackage(db: Prisma.TransactionClient, id: string, enabled?: boolean) {
  if (enabled === undefined) return;
  await db.examLivePackage.upsert({
    where: { id }, create: { id, enabled }, update: { enabled },
  });
  if (!enabled && await db.examLiveRoom.count({ where: { packageId: id, closed: null } })) {
    throw new HttpError('Selesaikan semua sesi paket ini terlebih dahulu.', 409);
  }
}
