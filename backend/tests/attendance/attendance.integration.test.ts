import { afterAll, beforeAll, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "../../src/config/prisma";
import {
  createApi,
  createUserWithToken,
  startHarness,
} from "../live-quiz/helpers/harness";

let server: Awaited<ReturnType<typeof startHarness>>;
let admin: ReturnType<typeof createApi>,
  mentor: typeof admin,
  member: typeof admin;
const owners: string[] = [],
  subjects: string[] = [],
  teachers: string[] = [];
const prefix = "ATT-" + randomUUID().slice(0, 8);
beforeAll(async () => {
  server = await startHarness();
  [admin, mentor, member] = (await Promise.all(
    (["ADMIN", "MENTOR", "MEMBER"] as const).map(async (role) => {
      const u = await createUserWithToken(
        role,
        role.toLowerCase() + prefix.slice(-3),
      );
      owners.push(u.user.id);
      return createApi(server.base, u.token);
    }),
  )) as [typeof admin, typeof mentor, typeof member];
});
afterAll(async () => {
  await server.close();
  await prisma.attendanceMeeting.deleteMany({
    where: { subjectId: { in: subjects } },
  });
  await prisma.attendanceSubject.deleteMany({
    where: { id: { in: subjects } },
  });
  await prisma.attendanceTeacher.deleteMany({
    where: { id: { in: teachers } },
  });
  await prisma.attendanceStudent.deleteMany({
    where: { name: { startsWith: prefix } },
  });
  await prisma.user.deleteMany({ where: { id: { in: owners } } });
});
it("enforces the mentor and admin boundary", async () => {
  for (const path of [
    "students",
    "report?start=2026-12-01&end=2026-12-31",
    "meetings/anything/history",
  ])
    expect((await mentor("GET", "/attendance/" + path)).status).toBe(403);
  expect(
    (
      await mentor("POST", "/attendance/subjects", {
        name: "Test",
        combined: true,
      })
    ).status,
  ).toBe(403);
  expect((await member("GET", "/attendance/catalog")).status).toBe(403);
});
it("saves two sessions, isolates concurrent edits, snapshots rosters and audits corrections", async () => {
  const full = "/attendance";
  const teacher = (
    await admin("POST", full + "/teachers", { name: prefix + " pengajar" })
  ).json.data;
  teachers.push(teacher.id);
  const subject = (
    await admin("POST", full + "/subjects", {
      name: prefix + " English",
      combined: false,
    })
  ).json.data;
  subjects.push(subject.id);
  const add = (names: string[], other = {}) =>
    admin("POST", full + "/students", {
      rows: names.map((name) => ({ name })),
      ...other,
    });
  const names = [prefix + " A (PPA)", prefix + " B"];
  expect((await add(names)).json.data.added).toBe(2);
  expect((await add(names)).json.data.skipped).toBe(2);
  expect(
    (
      await admin("POST", full + "/students", {
        rows: [{ name: names[0], distinct: true }],
      })
    ).json.data.added,
  ).toBe(1);
  const open = () =>
    mentor("POST", full + "/meetings", {
      date: "2026-12-12",
      subjectId: subject.id,
    });
  const [one, two] = await Promise.all([open(), open()]);
  let m = one.json.data;
  expect(m.id).toBe(two.json.data.id);
  await add([prefix + " future"]);
  expect((await open()).json.data.entries.length).toBe(m.entries.length);
  await add([prefix + " late"], { meetingId: m.id });
  m = (await open()).json.data;
  const row = m.entries.find((e: { name: string }) => e.name === names[1]);
  const session = (version: number, slot: number, changes: unknown[]) =>
    mentor("PUT", full + "/meetings/" + m.id + "/session", {
      version,
      slot,
      changes,
      teacherId: teacher.id,
    });
  const entry = (status: string, slot: number | null) => ({
    studentId: row.studentId,
    status,
    slot,
    note: "test",
  });
  const before = m.version;
  const parallel = await Promise.all([
    session(before, 1, [entry("Hadir", 1)]),
    session(before, 1, [entry("Hadir", 1)]),
  ]);
  expect(parallel.map((r) => r.status).sort()).toEqual([200, 409]);
  m = parallel.find((r) => r.status === 200)!.json.data;
  expect(m.sessions).toHaveLength(1);
  await admin("PUT", full + "/subjects/" + subject.id, {
    name: prefix + " revised",
    combined: true,
    active: false,
  });
  expect((await open()).json.data.subjectName).toBe(subject.name);
  m = (await session(m.version, 2, [entry("Hadir", 2)])).json.data;
  expect(m.sessions).toHaveLength(2);
  expect(
    m.entries.filter((e: { status: string }) => e.status === "Hadir"),
  ).toHaveLength(1);
  const query =
    full +
    "/report?start=2026-12-12&end=2026-12-12&subject=" +
    subject.id +
    "&teacher=" +
    teacher.id +
    "&student=" +
    encodeURIComponent(names[1]!);
  expect((await admin("GET", query)).json.data[0].entries).toMatchObject([
    { slot: 2, status: "Hadir" },
  ]);
  const close = () =>
    mentor("POST", full + "/meetings/" + m.id + "/close", {
      version: m.version,
    });
  expect((await close()).status).toBe(400);
  m = (
    await session(
      m.version,
      2,
      m.entries
        .filter((e: { slot: number | null }) => e.slot === null)
        .map((e: { studentId: string }) => ({
          studentId: e.studentId,
          status: "Izin",
          slot: null,
          note: "",
        })),
    )
  ).json.data;
  m = (await close()).json.data;
  expect(m.closed).toBe(true);
  m = (await session(m.version, 2, [entry("Belum diabsen", null)])).json.data;
  expect(m.closed).toBe(false);
  const changes = (await admin("GET", full + "/meetings/" + m.id + "/history"))
    .json.data;
  expect(
    changes.some((c: { action: string }) => c.action === "Tutup absensi"),
  ).toBe(true);
  expect(
    changes.some(
      (c: {
        details: {
          changes?: Array<{
            before: { slot: number };
            after: { slot: number };
          }>;
        };
      }) =>
        c.details.changes?.some(
          (d) => d.before.slot === 1 && d.after.slot === 2,
        ),
    ),
  ).toBe(true);
});
