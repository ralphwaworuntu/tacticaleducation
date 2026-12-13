import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { authenticateAccount, authorize } from "../../middlewares/auth";
import { HttpError } from "../../middlewares/errorHandler";

export const attendanceRouter = Router();
const route = attendanceRouter;
route.use(authenticateAccount, authorize(["MENTOR", "ADMIN"]));
const admin = authorize(["ADMIN"]);
const name = z.string().trim().min(1).max(190);
const day = z.iso.date();
const version = z.number().int().nonnegative();
const statuses = [
  "Belum diabsen",
  "Hadir",
  "Tidak hadir Sesi 1",
  "Izin",
  "Sakit",
  "Alpa",
] as const;
const entry = z.object({
  studentId: name,
  status: z.enum(statuses),
  slot: z.number().int().min(0).max(2).nullable(),
  note: z.string().trim().max(190),
});
const include = {
  sessions: { orderBy: { slot: "asc" } },
  entries: { orderBy: [{ name: "asc" }, { studentId: "asc" }] },
} satisfies Prisma.AttendanceMeetingInclude;
const key = (value: string) =>
  value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID");
const changed = () =>
  new HttpError(
    "Daftar sudah berubah. Muat ulang sebelum menyimpan kembali.",
    409,
  );

async function audit(
  tx: Prisma.TransactionClient,
  req: Request,
  meetingId: string,
  action: string,
  details: Prisma.InputJsonValue,
) {
  await tx.attendanceChange.create({
    data: {
      meetingId,
      actorId: req.user!.id,
      actorName: req.user!.name,
      action,
      details,
    },
  });
}

route.get("/catalog", async (req, res) => {
  const where = req.user!.role === "ADMIN" ? {} : { active: true };
  const [subjects, teachers] = await Promise.all([
    prisma.attendanceSubject.findMany({ where, orderBy: { name: "asc" } }),
    prisma.attendanceTeacher.findMany({ where, orderBy: { name: "asc" } }),
  ]);
  res.json({ data: { subjects, teachers } });
});

for (const kind of ["subjects", "teachers"] as const) {
  route.post("/" + kind, admin, async (req, res) => {
    const item =
      kind === "subjects"
        ? await prisma.attendanceSubject.create({
            data: z.object({ name, combined: z.boolean() }).parse(req.body),
          })
        : await prisma.attendanceTeacher.create({
            data: z.object({ name }).parse(req.body),
          });
    res.json({ data: item });
  });
  route.put("/" + kind + "/:id", admin, async (req, res) => {
    const id = String(req.params.id);
    const fields = z.object({ name, active: z.boolean() });
    const item =
      kind === "subjects"
        ? await prisma.attendanceSubject.update({
            where: { id },
            data: fields.extend({ combined: z.boolean() }).parse(req.body),
          })
        : await prisma.attendanceTeacher.update({
            where: { id },
            data: fields.parse(req.body),
          });
    res.json({ data: item });
  });
}

route.get("/students", admin, async (_req, res) => {
  const [students, meetings] = await Promise.all([
    prisma.attendanceStudent.findMany({
      where: { active: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
    prisma.attendanceMeeting.findMany({
      where: { closed: false },
      select: { id: true, date: true, subjectName: true },
      orderBy: { date: "desc" },
    }),
  ]);
  res.json({ data: { students, meetings } });
});

route.post("/students", admin, async (req, res) => {
  const { rows, meetingId } = z
    .object({
      rows: z
        .array(z.object({ name, distinct: z.boolean().default(false) }))
        .min(1),
      meetingId: name.optional(),
    })
    .parse(req.body);
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.attendanceStudent.findMany({
      select: { nameKey: true, ordinal: true, active: true },
    });
    const names = new Map<string, number>();
    for (const s of existing)
      names.set(s.nameKey, Math.max(names.get(s.nameKey) ?? 0, s.ordinal));
    const activeNames = new Set(
      existing.filter((s) => s.active).map((s) => s.nameKey),
    );
    const created = [];
    for (const row of rows) {
      const nameKey = key(row.name);
      const count = names.get(nameKey) ?? 0;
      if (activeNames.has(nameKey) && !row.distinct) continue;
      activeNames.add(nameKey);
      names.set(nameKey, count + 1);
      created.push({ name: row.name, nameKey, ordinal: count + 1 });
    }
    if (created.length)
      await tx.attendanceStudent.createMany({ data: created });
    if (meetingId && created.length) {
      const meeting = await tx.attendanceMeeting.updateMany({
        where: { id: meetingId, closed: false },
        data: { version: { increment: 1 } },
      });
      if (!meeting.count) throw changed();
      const added = await tx.attendanceStudent.findMany({
        where: {
          OR: created.map(({ nameKey, ordinal }) => ({ nameKey, ordinal })),
        },
      });
      await tx.attendanceEntry.createMany({
        data: added.map((s) => ({ meetingId, studentId: s.id, name: s.name })),
      });
      await audit(
        tx,
        req,
        meetingId,
        "Tambah peserta",
        added.map((s) => ({ name: s.name, studentId: s.id })),
      );
    }
    return { added: created.length, skipped: rows.length - created.length };
  });
  res.json({ data: result });
});

route.delete("/students/:id", admin, async (req, res) => {
  const id = String(req.params.id);
  await prisma.attendanceStudent.update({
    where: { id },
    data: { active: false },
  });
  res.json({ data: { id } });
});

route.put("/students/:id", admin, async (req, res) => {
  const value = name.parse(req.body.name);
  const id = String(req.params.id);
  const student = await prisma.$transaction(async (tx) => {
    const old = await tx.attendanceStudent.findUniqueOrThrow({ where: { id } });
    const nameKey = key(value);
    const max = await tx.attendanceStudent.aggregate({
      where: { nameKey },
      _max: { ordinal: true },
    });
    return tx.attendanceStudent.update({
      where: { id },
      data: {
        name: value,
        nameKey,
        ordinal:
          nameKey === old.nameKey ? old.ordinal : (max._max.ordinal ?? 0) + 1,
      },
    });
  });
  res.json({ data: student });
});

route.get("/meetings", async (req, res) => {
  res.json({
    data: await prisma.attendanceMeeting.findMany({
      where: { date: day.parse(req.query.date) },
      include: {
        sessions: { select: { slot: true } },
        _count: { select: { entries: { where: { status: { in: ["Belum diabsen", "Tidak hadir Sesi 1"] } } } } },
      },
      orderBy: { subjectName: "asc" },
    }),
  });
});

route.post("/meetings", async (req, res) => {
  const { date, subjectId } = z
    .object({ date: day, subjectId: name })
    .parse(req.body);
  const data = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM AttendanceSubject WHERE id = ${subjectId} FOR UPDATE`;
    const where = { date_subjectId: { date, subjectId } };
    const existing = await tx.attendanceMeeting.findUnique({ where, include });
    if (existing) return existing;
    const subject = await tx.attendanceSubject.findFirst({
      where: { id: subjectId, active: true },
    });
    if (!subject) throw new HttpError("Pelajaran tidak aktif.", 400);
    const students = await tx.attendanceStudent.findMany({
      where: { active: true },
    });
    if (!students.length)
      throw new HttpError(
        "Daftar siswa kosong. Minta admin menambahkan siswa terlebih dahulu.",
        400,
      );
    return tx.attendanceMeeting.create({
      data: {
        date,
        subjectId,
        subjectName: subject.name,
        combined: subject.combined,
        entries: {
          createMany: {
            data: students.map((s) => ({ studentId: s.id, name: s.name })),
          },
        },
      },
      include,
    });
  });
  res.json({ data });
});

route.get("/meetings/:id", async (req, res) => {
  const id = String(req.params.id);
  res.json({
    data: await prisma.attendanceMeeting.findUniqueOrThrow({
      where: { id },
      include,
    }),
  });
});

route.delete("/meetings/:id", async (req, res) => {
  const result = await prisma.attendanceMeeting.deleteMany({
    where: { id: String(req.params.id), version: version.parse(req.body?.version) },
  });
  if (!result.count) throw changed();
  res.sendStatus(204);
});

route.put("/meetings/:id/session", async (req, res) => {
  const id = String(req.params.id);
  const input = z
    .object({
      version,
      slot: z.number().int(),
      teacherId: name,
      changes: z.array(entry),
    })
    .parse(req.body);
  const data = await prisma.$transaction(
    async (tx) => {
      const locked = await tx.attendanceMeeting.updateMany({
        where: { id, version: input.version },
        data: { version: { increment: 1 } },
      });
      if (!locked.count) throw changed();
      const m = await tx.attendanceMeeting.findUniqueOrThrow({
        where: { id },
        include,
      });
      const slots = m.combined ? [0] : [1, 2];
      if (!slots.includes(input.slot))
        throw new HttpError("Sesi tidak sesuai pelajaran.", 400);
      const before = m.sessions.find((s) => s.slot === input.slot);
      const assigned = m.sessions[0];
      if (assigned && assigned.teacherId !== input.teacherId)
        throw new HttpError(
          "Semua sesi pelajaran pada tanggal ini harus memakai pengajar yang sama.",
          409,
        );
      const teacher = await tx.attendanceTeacher.findUnique({
        where: { id: input.teacherId },
      });
      if (!teacher || (!teacher.active && !assigned))
        throw new HttpError("Pilih pengajar aktif.", 400);
      const session = {
        teacherId: teacher.id,
        teacherName: assigned?.teacherName ?? teacher.name,
        actorName: req.user!.name,
      };
      const differences = [];
      for (const change of input.changes) {
        const old = m.entries.find((e) => e.studentId === change.studentId);
        if (
          !old ||
          (change.status === "Tidak hadir Sesi 1" &&
            (m.combined || input.slot !== 1)) ||
          (change.status === "Hadir"
            ? !slots.includes(change.slot ?? -1)
            : change.slot !== null)
        )
          throw new HttpError("Peserta atau sesi tidak sesuai.", 400);
        if (
          change.status === "Alpa" &&
          !m.combined &&
          input.slot !== 2 &&
          !m.sessions.some((s) => s.slot === 2)
        )
          throw new HttpError("Tinjau alpa pada sesi terakhir.", 400);
        const values = {
          status: change.status,
          slot: change.slot,
          note: change.note,
        };
        await tx.attendanceEntry.update({
          where: {
            meetingId_studentId: { meetingId: id, studentId: old.studentId },
          },
          data: values,
        });
        differences.push({
          studentId: old.studentId,
          name: old.name,
          before: { status: old.status, slot: old.slot, note: old.note },
          after: values,
        });
      }
      await tx.attendanceSession.upsert({
        where: { meetingId_slot: { meetingId: id, slot: input.slot } },
        create: { meetingId: id, slot: input.slot, ...session },
        update: { ...session, savedAt: new Date() },
      });
      if (
        m.closed &&
        input.changes.some((c) =>
          ["Belum diabsen", "Tidak hadir Sesi 1"].includes(c.status),
        )
      )
        await tx.attendanceMeeting.update({
          where: { id },
          data: { closed: false },
        });
      await audit(tx, req, id, "Simpan sesi", {
        slot: input.slot,
        previousTeacher: before?.teacherName ?? null,
        teacher: session.teacherName,
        changes: differences,
      });
      return tx.attendanceMeeting.findUniqueOrThrow({ where: { id }, include });
    },
    { timeout: 30000 },
  );
  res.json({ data });
});

route.post("/meetings/:id/close", async (req, res) => {
  const id = String(req.params.id);
  const result = await prisma.$transaction(async (tx) => {
    const saved = await tx.attendanceMeeting.updateMany({
      where: { id, version: version.parse(req.body.version), closed: false },
      data: { version: { increment: 1 }, closed: true },
    });
    if (!saved.count) throw changed();
    const m = await tx.attendanceMeeting.findUniqueOrThrow({
      where: { id },
      include,
    });
    if (
      m.sessions.length !== (m.combined ? 1 : 2) ||
      m.entries.some((e) =>
        ["Belum diabsen", "Tidak hadir Sesi 1"].includes(e.status),
      )
    )
      throw new HttpError(
        "Simpan semua sesi dan lengkapi status setiap siswa sebelum menutup pertemuan.",
        400,
      );
    await audit(tx, req, id, "Tutup absensi", {});
    return m;
  });
  res.json({ data: result });
});

route.get("/report", admin, async (req, res) => {
  const { start, end, subject, teacher, student } = z
    .object({
      start: day,
      end: day,
      subject: z.string().default(""),
      teacher: z.string().default(""),
      student: z.string().trim().default(""),
    })
    .parse(req.query);
  if (start > end) throw new HttpError("Rentang tanggal tidak valid.", 400);
  const meetings = await prisma.attendanceMeeting.findMany({
    where: {
      date: { gte: start, lte: end },
      ...(subject ? { subjectId: subject } : {}),
      ...(teacher ? { sessions: { some: { teacherId: teacher } } } : {}),
    },
    include,
    orderBy: [{ date: "asc" }, { subjectName: "asc" }],
  });
  const data = meetings
    .map((m) => {
      const slots = m.sessions
        .filter((s) => !teacher || s.teacherId === teacher)
        .map((s) => s.slot);
      return {
        ...m,
        entries: m.entries.filter(
          (e) =>
            key(e.name).includes(key(student)) &&
            (!teacher || (e.slot !== null && slots.includes(e.slot))),
        ),
      };
    })
    .filter((m) => !student || m.entries.length);
  res.json({ data });
});

route.get("/meetings/:id/history", admin, async (req, res) => {
  res.json({
    data: await prisma.attendanceChange.findMany({
      where: { meetingId: String(req.params.id) },
      orderBy: { createdAt: "desc" },
    }),
  });
});

route.use(
  (error: unknown, _req: Request, _res: Response, next: NextFunction) => {
    if (error instanceof z.ZodError)
      return next(
        new HttpError("Data absensi tidak valid. Periksa kembali isian.", 400),
      );
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025")
        return next(new HttpError("Data tidak ditemukan.", 404));
      if (error.code === "P2002" || error.code === "P2034")
        return next(changed());
    }
    next(error);
  },
);
