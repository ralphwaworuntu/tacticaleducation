// Run from backend with node -r ts-node/register/transpile-only scripts/test-exam-live.cjs
const assert = require("node:assert/strict");
require("dotenv").config();
assert(
  ["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  ),
);
const express = require("express"),
  app = express();
const { examLive, expireRooms } = require("../src/modules/exams/examLive");
const { prisma: p } = require("../src/config/prisma");
const { errorHandler } = require("../src/middlewares/errorHandler");
app.use(
  express.json(),
  (req, res, next) => {
    const id = req.get("actor");
    req.user = {
      id,
      name: id,
      role:
        id === "admin"
          ? "ADMIN"
          : ["host", "otherHost"].includes(id)
            ? "MENTOR"
            : "MEMBER",
    };
    next();
  },
  examLive,
  errorHandler,
);
const server = app.listen(0, "127.0.0.1", () =>
  run()
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      server.close();
      await p.$disconnect();
    }),
);
async function call(actor, path, data, expected = 200) {
  const res = await fetch("http://127.0.0.1:" + server.address().port + path, {
    method: data ? "POST" : "GET",
    headers: { actor, "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const response = await res.json();
  assert.equal(
    res.status,
    expected,
    actor + " " + path + " " + response.message,
  );
  return response.data;
}
async function run() {
  const list = await call("admin", "/packages");
  for (const kind of ["practice", "tryout", "cermat"]) {
    const pkg = list.find(
      (x) =>
        x.id.startsWith(kind) &&
        x.total &&
        !x.enabled &&
        (x.available === undefined || x.available >= x.total) &&
        (!x.openAt || Date.parse(x.openAt) <= Date.now()) &&
        (!x.closeAt || Date.parse(x.closeAt) > Date.now()),
    );
    assert(pkg, "No local fixture " + kind);
    const id = pkg.id;
    assert(
      !(await p.examLivePackage.findUnique({ where: { id } })),
      "Need unused fixture",
    );
    let roomId, nextId, extraId;
    try {
      await call("host", "/packages", { id, enabled: true }, 403);
      await call("admin", "/packages", { id, enabled: true });
      const r = await call("host", "/rooms", {
        title: "Local QA",
        packageId: id,
        seconds: 300,
        scheduled: new Date().toISOString(),
      });
      roomId = r.id;
      assert.equal(r.total, pkg.total);
      assert.equal(r.seconds, kind === "cermat" ? 300 : pkg.seconds);
      const path = "/rooms/" + roomId;
      const act = (who, action, body = {}, code) =>
        call(who, path, { action, ...body }, code);
      await call("admin", "/packages", { id, enabled: false }, 409);
      await act("student", "apply");
      await act("student", "begin", {}, 403);
      await act("host", "approved", { ids: ["student"] });
      await act("host", "start");
      await act("student", "begin");
      const qs = path + "/questions";
      const paper = await call("student", qs);
      assert(!/isCorrect|explanation/.test(JSON.stringify(paper)));
      await act("student", "save", { version: 0, index: 0, choices: [0] });
      await act("student", "save", { version: 0, index: 0, choices: [1] }, 409);
      assert.equal((await call("host", path)).ranking.length, 0);
      await act("student", "finish", { version: 1 });
      await act("student", "save", { version: 1, index: 0, choices: [1] }, 403);
      await call("student", qs, null, 403);
      const first = await call("host", path);
      assert.equal(first.ranking.length, 1);
      for (const name of ["late", "absent"]) await act(name, "apply");
      await act("host", "approved", { ids: ["late", "absent"] });
      await act("late", "begin");
      assert.equal((await call("late", path)).deadline, first.deadline);
      await act("otherHost", "close", {}, 403);
      await act("admin", "release", {}, 409);
      await act("host", "next", {}, 409);
      await p.examLiveRoom.update({
        where: { id: roomId },
        data: { deadline: new Date() },
      });
      await act("late", "save", { version: 0, index: 0, choices: [0] }, 409);
      await expireRooms();
      assert.equal((await call("host", path)).ranking.length, 2);
      await call("late", qs, null, 403);
      await act("host", "close");
      await call("student", qs, null, 403);
      await act("host", "release", {}, 403);
      await act("otherHost", "next", {}, 403);
      const next = await act("host", "next");
      nextId = next.id;
      assert.equal(next.sessionNumber, r.sessionNumber + 1);
      assert.equal(next.seconds, r.seconds);
      assert.equal(next.total, r.total);
      assert.equal((await act("host", "next")).id, nextId);
      const path2 = "/rooms/" + nextId;
      // The lobby already protects the package, even before the timer starts.
      await act("admin", "release", {}, 409);
      assert.equal((await call("admin", path)).reviewBlocked, true);
      await call("student", qs, null, 403);
      assert.equal((await call("host", path2)).entries.length, 0);
      await call("student", path2, { action: "apply" });
      assert.deepEqual(
        (await call("host", path2)).entries[0].previousSessions,
        [r.sessionNumber],
      );
      await call("host", path2, { action: "approved", ids: ["student"] });
      await call("host", path2, { action: "start" });
      await call("student", path2, { action: "begin" });
      await act("admin", "release", {}, 409);
      await call("student", qs, null, 403);
      await call("host", path2, { action: "close" });
      assert.equal((await call("host", path2)).ranking.length, 1);
      await act("admin", "release");
      await call("student", path2 + "/questions", null, 403);
      assert(
        "isCorrect" in (await call("student", qs)).questions[0].options[0],
      );
      await call("absent", qs, null, 403);
      await call("other", qs, null, 403);
      // A new independent session by another mentor pauses existing reviews.
      extraId = (
        await call("otherHost", "/rooms", {
          title: "Parallel QA",
          packageId: id,
          seconds: 300,
          scheduled: new Date().toISOString(),
        })
      ).id;
      await act("admin", "release", {}, 409);
      await call("admin", path2, { action: "release" }, 409);
      const paused = await call("student", path);
      assert.equal(paused.releasedAt, null);
      assert(!("correct" in paused.mine));
      assert.equal(
        (await call("host", "/rooms")).find((x) => x.id === roomId)
          .reviewBlocked,
        true,
      );
      await call("student", qs, null, 403);
      await call("otherHost", "/rooms/" + extraId, { action: "close" });
      assert(
        "isCorrect" in (await call("student", qs)).questions[0].options[0],
      );
      await call("admin", path2, { action: "release" });
      assert(
        "isCorrect" in
          (await call("student", path2 + "/questions")).questions[0].options[0],
      );
      assert((await p.examLivePackage.findUnique({ where: { id } })).enabled);
      console.log(kind, "passed");
    } finally {
      if (extraId) await p.examLiveRoom.delete({ where: { id: extraId } });
      if (nextId) {
        await p.examLiveEntry.deleteMany({ where: { roomId: nextId } });
        await p.examLiveRoom.delete({ where: { id: nextId } });
      }
      if (roomId) {
        await p.examLiveEntry.deleteMany({ where: { roomId } });
        await p.examLiveRoom.delete({ where: { id: roomId } });
      }
      await p.examLivePackage.deleteMany({ where: { id } });
    }
  }
}
