import { setLivePackage } from "./livePackages";
import { Router, Request, Response, NextFunction } from "express";
import { Prisma, ExamLiveRoom, ExamLiveEntry } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { HttpError } from "../../middlewares/errorHandler";
import { generateSessionSet, parseCermatMode } from "../../utils/cermat";
import { gradeAnswerDetailed } from "../../utils/examGrading";
import { getCermatConfig } from "./cermat.service";

type DB = Prisma.TransactionClient;
type Question = {
  prompt: string;
  imageUrl?: string | null;
  explanation?: string | null;
  explanationImageUrl?: string | null;
  multipleCorrect: boolean;
  tokens?: string[];
  options: { label: string; imageUrl?: string | null; isCorrect: boolean }[];
};
type Answers = Record<string, number[]>;
function check(
  value: unknown,
  message = "Akses tidak diizinkan",
  code = 403,
): asserts value {
  if (!value) throw new HttpError(message, code);
}
const staff = (req: Request) => ["MENTOR", "ADMIN"].includes(req.user!.role);
const admin = (req: Request) => req.user!.role === "ADMIN";
const meta = {
  sessionNumber: true,
  releasedAt: true,
  id: true,
  title: true,
  owner: true,
  tutor: true,
  subject: true,
  packageId: true,
  scheduled: true,
  started: true,
  closed: true,
  deadline: true,
  total: true,
  seconds: true,
};
const publicEntry = {
  name: true,
  status: true,
  started: true,
  finished: true,
  answered: true,
  score: true,
};
async function catalog() {
  const [t, p, c, flags] = await Promise.all([
    prisma.tryout.findMany({
      select: {
        id: true,
        name: true,
        durationMinutes: true,
        totalQuestions: true,
        openAt: true,
        closeAt: true,
        _count: { select: { questions: true } },
      },
    }),
    prisma.practiceSet.findMany({
      select: {
        id: true,
        title: true,
        durationMinutes: true,
        totalQuestions: true,
        openAt: true,
        closeAt: true,
        _count: { select: { questions: true } },
      },
    }),
    getCermatConfig(),
    prisma.examLivePackage.findMany({ where: { enabled: true } }),
  ]);
  const enabled = new Set(flags.map((f) => f.id));
  return [
    ...t.map((x) => ({
      id: "tryout:" + x.id,
      name: "Tryout · " + x.name,
      title: x.name,
      available: x._count.questions,
      total: x.totalQuestions || x._count.questions,
      openAt: x.openAt,
      closeAt: x.closeAt,
      seconds: x.durationMinutes * 60,
    })),
    ...p.map((x) => ({
      id: "practice:" + x.id,
      name: "Latihan · " + x.title,
      title: x.title,
      available: x._count.questions,
      total: x.totalQuestions || x._count.questions,
      openAt: x.openAt,
      closeAt: x.closeAt,
      seconds: x.durationMinutes * 60,
    })),
    ...["NUMBER", "LETTER", "IMAGE"].map((m, i) => ({
      available: undefined,
      openAt: null,
      closeAt: null,
      id: "cermat:" + m,
      name: "Kecermatan · " + ["Angka", "Huruf", "Gambar"][i],
      total: c.questionCount * c.totalSessions,
      seconds: c.durationSeconds * c.totalSessions,
    })),
  ].map((x) => ({ ...x, enabled: enabled.has(x.id) }));
}
function checkWindow(openAt: Date | null, closeAt: Date | null, at: Date) {
  check(
    !openAt || at >= openAt,
    "Jadwal lebih awal dari waktu buka paket.",
    409,
  );
  check(
    !closeAt || at < closeAt,
    "Paket sudah ditutup pada waktu tersebut. Periksa jadwal paket.",
    409,
  );
}
async function snapshot(key: string) {
  const [kind, id] = key.split(":");
  check(id);
  const include = { options: true };
  const orderBy = { order: "asc" as const };
  if (kind === "tryout")
    return prisma.tryoutQuestion.findMany({
      where: { tryoutId: id },
      include,
      orderBy,
    });
  if (kind === "practice")
    return prisma.practiceQuestion.findMany({
      where: { setId: id },
      include,
      orderBy,
    });
  const c = await getCermatConfig();
  return Array.from({ length: c.totalSessions }, (_, i) => {
    const group = generateSessionSet(
      c.questionCount,
      parseCermatMode(id),
      i + 1,
    );
    return group.questions.map((q) => ({
      prompt: "Kolom " + (i + 1) + " · Pilih yang hilang",
      tokens: q.sequence,
      multipleCorrect: false,
      explanation: "Pilihan ini tidak terdapat dalam urutan soal.",
      options: group.baseSet.map((label) => ({
        label,
        isCorrect: label === q.answer,
      })),
    }));
  }).flat();
}
function safe(q: Question) {
  return {
    prompt: q.prompt,
    imageUrl: q.imageUrl,
    tokens: q.tokens,
    multipleCorrect:
      q.multipleCorrect || q.options.filter((o) => o.isCorrect).length > 1,
    options: q.options.map(({ label, imageUrl }) => ({ label, imageUrl })),
  };
}
function grade(room: ExamLiveRoom, e: ExamLiveEntry, finished: Date) {
  const answers = e.answers as Answers;
  let credit = 0,
    correct = 0;
  (room.questions as Question[]).forEach((q, i) => {
    const ids = q.options.flatMap((o, j) => (o.isCorrect ? [String(j)] : []));
    const g = gradeAnswerDetailed((answers[i] ?? []).map(String), ids);
    credit += g.credit;
    if (g.isCorrect) correct++;
  });
  const pct = (credit / room.total) * 100;
  return {
    finished,
    correct,
    score: room.packageId.startsWith("cermat:")
      ? Math.round(pct)
      : Number(pct.toFixed(4)),
  };
}
// A shared room lock allows parallel submissions. Closing takes an exclusive lock.
async function locked<T>(
  id: string,
  fn: (db: DB, r: ExamLiveRoom, now: Date) => Promise<T>,
  participant?: string,
) {
  return prisma.$transaction(
    async (db) => {
      if (participant) {
        await db.$queryRaw`SELECT id FROM ExamLiveRoom WHERE id = ${id} LOCK IN SHARE MODE`;
        await db.$queryRaw`SELECT userId FROM ExamLiveEntry WHERE roomId = ${id} AND userId = ${participant} FOR UPDATE`;
      } else
        await db.$queryRaw`SELECT id FROM ExamLiveRoom WHERE id = ${id} FOR UPDATE`;
      const room = await db.examLiveRoom.findUnique({ where: { id } });
      check(room, "Sesi tidak ditemukan", 404);
      return fn(db, room, new Date());
    },
    {
      timeout: 30000,
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    },
  );
}
async function collect(db: DB, r: ExamLiveRoom, end: Date) {
  const list = await db.examLiveEntry.findMany({
    where: { roomId: r.id, started: { not: null }, finished: null },
  });
  for (const e of list)
    await db.examLiveEntry.update({
      where: { roomId_userId: { roomId: r.id, userId: e.userId } },
      data: grade(r, e, end),
    });
}
let sweeping = false;
export async function expireRooms() {
  if (sweeping) return;
  sweeping = true;
  try {
    const due = await prisma.examLiveRoom.findMany({
      where: {
        closed: null,
        deadline: { lte: new Date() },
        entries: { some: { started: { not: null }, finished: null } },
      },
      select: { id: true },
    });
    for (const { id } of due)
      await locked(id, async (db, r) => collect(db, r, r.deadline!));
  } finally {
    sweeping = false;
  }
}
// Session creation and review release must serialize on the same package.
async function lockPackage(db: DB, packageId: string) {
  const flag = await db.$queryRaw<
    { enabled: number }[]
  >`SELECT enabled FROM ExamLivePackage WHERE id=${packageId} FOR UPDATE`;
  return flag[0]?.enabled;
}

async function hasOpenSession(db: DB, packageId: string) {
  return !!(await db.examLiveRoom.findFirst({
    where: { packageId, closed: null },
    select: { id: true },
  }));
}

async function nextNumber(db: DB, packageId: string) {
  check(
    await lockPackage(db, packageId),
    "Aktifkan Live pada paket terlebih dahulu.",
    409,
  );

  const last = await db.examLiveRoom.findFirst({
    where: { packageId },
    orderBy: { sessionNumber: "desc" },
    select: { sessionNumber: true },
  });
  return (last?.sessionNumber ?? 0) + 1;
}
const input = z.object({
  title: z.string().trim().min(1).max(120),
  packageId: z.string(),
  scheduled: z.string().datetime(),
  seconds: z.number().int().min(10).max(86400),
});
export const examLive = Router();
function route(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await fn(req);
      res.json({ data, success: true });
    } catch (e) {
      next(
        e instanceof z.ZodError ? new HttpError("Periksa isian Anda", 400) : e,
      );
    }
  };
}
examLive.get(
  "/packages",
  route(async (req) => {
    check(staff(req));
    return (await catalog()).filter((x) => admin(req) || x.enabled);
  }),
);
examLive.post(
  "/packages",
  route(async (req) => {
    check(admin(req));
    const { id, enabled } = z
      .object({ id: z.string(), enabled: z.boolean() })
      .parse(req.body);
    check((await catalog()).some((p) => p.id === id));
    return prisma.$transaction(async (db) => {
      await setLivePackage(db, id, enabled);
      return { id, enabled };
    });
  }),
);
examLive.post(
  "/rooms",
  route(async (req) => {
    check(staff(req));
    const data = input.parse(req.body);
    const pkg = (await catalog()).find(
      (p) => p.id === data.packageId && p.enabled,
    );
    check(pkg, "Pilih paket live");
    const scheduled = new Date(data.scheduled);
    const bank = await snapshot(pkg.id);
    if (pkg.available !== undefined) {
      check(
        !pkg.closeAt || pkg.closeAt > new Date(),
        "Jadwal paket sudah berakhir. Perbarui pengaturan paket.",
        409,
      );
      checkWindow(pkg.openAt, pkg.closeAt, scheduled);
      check(
        bank.length >= pkg.total,
        `Paket memerlukan ${pkg.total} soal, tersedia ${bank.length}.`,
        409,
      );
      data.seconds = pkg.seconds;
      // Draw once for the whole class. The stored order stays stable on reconnect.
      for (let i = bank.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bank[i], bank[j]] = [bank[j]!, bank[i]!];
      }
    }
    const questions = bank.slice(0, pkg.total);
    check(
      questions.length &&
        questions.every((q) => q.options.some((o) => o.isCorrect)),
      "Soal kosong atau kunci belum lengkap.",
      400,
    );
    return prisma.$transaction(async (db) => {
      const sessionNumber = await nextNumber(db, pkg.id);
      return db.examLiveRoom.create({
        data: {
          ...data,
          sessionNumber,
          owner: req.user!.id,
          tutor: req.user!.name,
          subject: pkg.name,
          total: questions.length,
          questions: JSON.parse(JSON.stringify(questions)),
        },
        select: meta,
      });
    });
  }),
);
examLive.get(
  "/rooms",
  route(async (req) => {
    const userId = req.user!.id;
    const rooms = await prisma.examLiveRoom.findMany({
      where: admin(req)
        ? {}
        : staff(req)
          ? { owner: userId }
          : { OR: [{ closed: null }, { entries: { some: { userId } } }] },
      select: {
        ...meta,
        entries: { where: { userId }, select: publicEntry },
        _count: { select: { entries: true } },
      },
      orderBy: { scheduled: "desc" },
    });
    // A mentor may not see the open sessions owned by other mentors.
    const packages = rooms
      .filter((r) => r.closed && r.started)
      .map((r) => r.packageId);
    const blocked = new Set(
      packages.length
        ? (
            await prisma.examLiveRoom.groupBy({
              by: ["packageId"],
              where: { packageId: { in: packages }, closed: null },
            })
          ).map((r) => r.packageId)
        : [],
    );
    return rooms.map((r) => ({
      ...r,
      reviewBlocked: !!r.closed && blocked.has(r.packageId),
      releasedAt: blocked.has(r.packageId) ? null : r.releasedAt,
    }));
  }),
);
function manage(req: Request, r: { owner: string }) {
  return admin(req) || (staff(req) && r.owner === req.user!.id);
}
examLive.get(
  "/rooms/:id",
  route(async (req) => {
    const id = String(req.params.id),
      userId = req.user!.id;
    const r = await prisma.examLiveRoom.findUnique({
      where: { id },
      select: meta,
    });
    check(r && (!staff(req) || manage(req, r)));
    const mine = await prisma.examLiveEntry.findUnique({
      where: { roomId_userId: { roomId: id, userId } },
    });
    check(!r.closed || staff(req) || mine);
    const roster =
      staff(req) || mine?.status === "approved"
        ? await prisma.examLiveEntry.findMany({
            where: {
              roomId: id,
              ...(!staff(req) ? { status: "approved" } : {}),
            },
            select: { ...publicEntry, userId: true, correct: true },
          })
        : [];
    const previous = staff(req)
      ? await prisma.examLiveEntry.findMany({
          where: {
            userId: { in: roster.map((e) => e.userId) },
            roomId: { not: id },
            started: { not: null },
            room: { packageId: r.packageId },
          },
          select: { userId: true, room: { select: { sessionNumber: true } } },
        })
      : [];
    const nextRoom =
      staff(req) && r.closed
        ? await prisma.examLiveRoom.findUnique({
            where: { previousId: id },
            select: { id: true, sessionNumber: true },
          })
        : null;
    const entries = roster.map(({ correct, userId: id, ...e }) => ({
      ...e,
      ...(staff(req)
        ? {
            userId: id,
            previousSessions: previous
              .filter((row) => row.userId === id)
              .map((row) => row.room.sessionNumber),
            ...(r.closed ? { correct } : {}),
          }
        : {}),
    }));
    const duration = (e: (typeof roster)[number]) =>
      Number(e.finished) - Number(e.started);
    const ranking = roster
      .filter((e) => e.finished)
      .sort(
        (a, b) =>
          b.score! - a.score! ||
          b.correct! - a.correct! ||
          duration(a) - duration(b) ||
          Number(a.finished) - Number(b.finished),
      )
      .map((e) => ({ name: e.name, score: e.score, me: e.userId === userId }));
    const reviewBlocked =
      !!r.closed && (await hasOpenSession(prisma, r.packageId));
    const releasedAt = reviewBlocked ? null : r.releasedAt;
    return {
      ...r,
      reviewBlocked,
      releasedAt,
      entries,
      nextRoom,
      ranking,
      mine: mine
        ? {
            status: mine.status,
            started: mine.started,
            finished: mine.finished,
            score: mine.score,
            answered: mine.answered,
            ...(releasedAt ? { correct: mine.correct } : {}),
          }
        : null,
      now: Date.now(),
    };
  }),
);
examLive.get(
  "/rooms/:id/questions",
  route(async (req) => {
    const id = String(req.params.id);
    const e = await prisma.examLiveEntry.findUnique({
      where: { roomId_userId: { roomId: id, userId: req.user!.id } },
      include: { room: true },
    });
    check(e?.started && e.status === "approved");
    const r = e.room;
    const review =
      !!(r.closed && r.releasedAt && e.finished) &&
      !(await hasOpenSession(prisma, r.packageId));
    check(
      review ||
        (!r.closed && !e.finished && r.deadline && r.deadline > new Date()),
      "Soal dan pembahasan terkunci",
    );
    return {
      answers: e.answers,
      version: e.version,
      questions: (r.questions as Question[]).map((q) => (review ? q : safe(q))),
    };
  }),
);
examLive.post(
  "/rooms/:id",
  route(async (req) => {
    const roomId = String(req.params.id),
      userId = req.user!.id;
    const { action, ids, index, choices, version } = z
      .object({
        action: z.string(),
        ids: z.array(z.string()).optional(),
        index: z.number().int().nonnegative().optional(),
        choices: z.array(z.number().int().nonnegative()).optional(),
        version: z.number().int().optional(),
      })
      .parse(req.body);
    return locked(
      roomId,
      async (db, r, now) => {
        if (action === "release") {
          check(admin(req));
          check(
            r.closed && r.started,
            "Selesaikan ujian terlebih dahulu.",
            409,
          );
          await lockPackage(db, r.packageId);
          check(
            !(await hasOpenSession(db, r.packageId)),
            "Selesaikan semua sesi pada paket ini sebelum membuka kunci jawaban dan pembahasan.",
            409,
          );
          if (!r.releasedAt)
            await db.examLiveRoom.update({
              where: { id: roomId },
              data: { releasedAt: now },
            });
          return true;
        }
        if (action === "next") {
          check(manage(req, r));
          check(r.closed, "Selesaikan sesi ini terlebih dahulu.", 409);
          const existing = await db.examLiveRoom.findUnique({
            where: { previousId: roomId },
            select: meta,
          });
          if (existing) return existing;
          const sessionNumber = await nextNumber(db, r.packageId);
          const [kind, key] = r.packageId.split(":");
          let scheduled = now;
          if (key && (kind === "tryout" || kind === "practice")) {
            const args = {
              where: { id: key },
              select: { openAt: true, closeAt: true },
            };
            const source =
              kind === "tryout"
                ? await db.tryout.findUnique(args)
                : await db.practiceSet.findUnique(args);
            check(source, "Paket tidak ditemukan.", 404);
            if (source.openAt && source.openAt > scheduled)
              scheduled = source.openAt;
            checkWindow(source.openAt, source.closeAt, scheduled);
          }
          return db.examLiveRoom.create({
            data: {
              owner: r.owner,
              tutor: r.tutor,
              packageId: r.packageId,
              subject: r.subject,
              title: r.title,
              scheduled,
              seconds: r.seconds,
              total: r.total,
              questions: r.questions as Prisma.InputJsonValue,
              sessionNumber,
              previousId: roomId,
            },
            select: meta,
          });
        }
        check(!r.closed, "Sesi sudah ditutup", 409);
        if (action === "close") {
          check(manage(req, r));
          if (r.started)
            await collect(db, r, r.deadline! < now ? r.deadline! : now);
          await db.examLiveRoom.update({
            where: { id: roomId },
            data: { closed: now },
          });
          return true;
        }
        check(!r.deadline || now < r.deadline, "Waktu habis", 409);
        if (staff(req)) {
          check(manage(req, r));
          if (action === "start") {
            check(!r.started, "Ujian sudah dimulai", 409);
            const [kind, id] = r.packageId.split(":");
            if (id && (kind === "tryout" || kind === "practice")) {
              const args = {
                where: { id },
                select: { openAt: true, closeAt: true },
              };
              const source =
                kind === "tryout"
                  ? await db.tryout.findUnique(args)
                  : await db.practiceSet.findUnique(args);
              check(source, "Paket tidak ditemukan.", 404);
              checkWindow(source.openAt, source.closeAt, now);
            }
            await db.examLiveRoom.update({
              where: { id: roomId },
              data: {
                started: now,
                deadline: new Date(+now + r.seconds * 1000),
              },
            });
          } else {
            check(ids?.length && ["approved", "rejected"].includes(action));
            await db.examLiveEntry.updateMany({
              where: { roomId, userId: { in: ids }, status: "pending" },
              data: { status: action },
            });
          }
          return true;
        }
        const where = { roomId_userId: { roomId, userId } };
        const e = await db.examLiveEntry.findUnique({ where });
        if (action === "apply") {
          check(!e, "Pengajuan sudah tercatat", 409);
          await db.examLiveEntry.create({
            data: { roomId, userId, name: req.user!.name },
          });
          return true;
        }
        check(e?.status === "approved" && r.started && !e.finished);
        if (action === "begin") {
          if (!e.started)
            await db.examLiveEntry.update({ where, data: { started: now } });
          return true;
        }
        check(e.started);
        check(
          e.version === version,
          "Jawaban berubah di perangkat lain. Muat ulang halaman.",
          409,
        );
        if (action === "finish") {
          await db.examLiveEntry.update({ where, data: grade(r, e, now) });
          return true;
        }
        check(action === "save" && index !== undefined && choices);
        const q = (r.questions as Question[])[index];
        check(
          q &&
            choices.every((i) => i < q.options.length) &&
            new Set(choices).size === choices.length &&
            (safe(q).multipleCorrect || choices.length <= 1),
        );
        const answers = e.answers as Answers;
        if (choices.length) answers[index] = choices;
        else delete answers[index];
        return db.examLiveEntry.update({
          where,
          data: {
            answers,
            answered: Object.keys(answers).length,
            version: { increment: 1 },
          },
          select: { version: true },
        });
      },
      !staff(req) && action !== "apply" ? userId : undefined,
    );
  }),
);
