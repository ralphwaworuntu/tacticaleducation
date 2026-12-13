import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import {
  dateWita,
  shiftDay,
  root,
  Shell,
  slotName,
  timeWita,
  useCatalog,
  useTask,
  type Meeting,
} from "./shared";
import {
  downloadSpreadsheet,
  downloadReport,
  sessionCounts,
  statusCounts,
  totals,
  type Filters,
} from "./report";
import { downloadAttendanceSummaryImage } from "./imageExport";

type Change = {
  id: string;
  actorName: string;
  createdAt: string;
  action: string;
  details: {
    slot?: number;
    teacher?: string;
    previousTeacher?: string;
    changes?: Array<{
      name: string;
      before: { status: string; slot: number | null; note: string };
      after: { status: string; slot: number | null; note: string };
    }>;
  };
};
function History({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["attendance-history", id],
    queryFn: () => apiGet<Change[]>(root + "/meetings/" + id + "/history"),
  });
  return (
    <div>
      {q.isError && <p>Riwayat gagal dimuat.</p>}
      {q.data?.map((h) => (
        <div key={h.id} className="py-2">
          <strong>
            {h.action} · {h.actorName}
          </strong>{" "}
          · {timeWita(h.createdAt)}
          {h.details.teacher && (
            <p>
              {slotName(h.details.slot!)} ·{" "}
              {h.details.previousTeacher &&
              h.details.previousTeacher !== h.details.teacher
                ? h.details.previousTeacher + " → "
                : ""}
              {h.details.teacher}
            </p>
          )}
          {h.details.changes?.map((c, i) => (
            <small className="block" key={i}>
              {c.name}:{" "}
              {[c.before, c.after]
                .map((v) =>
                  [v.status, v.slot !== null ? slotName(v.slot) : "", v.note]
                    .filter(Boolean)
                    .join(" · "),
                )
                .join(" → ")}
            </small>
          ))}
        </div>
      ))}
    </div>
  );
}
export function AttendanceReportPage() {
  const today = dateWita();
  const initial = {
    start: today,
    end: today,
    subject: "",
    teacher: "",
    student: "",
  };
  const [draft, setDraft] = useState<Filters>(initial),
    [filters, setFilters] = useState<Filters>(initial);
  const [history, setHistory] = useState("");
  const catalog = useCatalog();
  const { busy, run } = useTask();
  const report = useQuery({
    queryKey: ["attendance-report", filters],
    queryFn: () => apiGet<Meeting[]>(root + "/report", { params: filters }),
    refetchInterval: 15000,
  });
  const meetings = report.data ?? [],
    total = totals(meetings);
  const caption =
    [
      catalog.data?.subjects.find((s) => s.id === filters.subject)?.name,
      catalog.data?.teachers.find((t) => t.id === filters.teacher)?.name,
      filters.student,
    ]
      .filter(Boolean)
      .join(" · ") || "Semua pelajaran, pengajar, dan siswa";
  function field(k: keyof Filters, v: string) {
    setDraft((p) => ({ ...p, [k]: v }));
  }
  function period(days: "today" | "week" | "month") {
    const utc = new Date(today + "T00:00:00Z");
    const start =
      days === "week"
        ? shiftDay(today, -((utc.getUTCDay() + 6) % 7))
        : days === "month"
          ? today.slice(0, 8) + "01"
          : today;
    const end =
      days === "week"
        ? shiftDay(start, 6)
        : days === "month"
          ? new Date(Date.UTC(utc.getUTCFullYear(), utc.getUTCMonth() + 1, 0))
              .toISOString()
              .slice(0, 10)
          : today;
    setDraft({ ...draft, start, end });
  }
  return (
    <Shell title="Rekap Absensi">
      <div className="att-panel">
        <div className="att-tools">
          {(["today", "week", "month"] as const).map((v, i) => (
            <Button
              variant="outline"
              key={v}
              onClick={() => period(v)}
              className={
                [
                  "border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100 hover:text-sky-800",
                  "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800",
                  "border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100 hover:text-violet-800",
                ][i]
              }
            >
              {["Hari ini", "Minggu ini", "Bulan ini"][i]}
            </Button>
          ))}
        </div>
        <form
          className="att-tools"
          onSubmit={(e) => {
            e.preventDefault();
            setFilters({ ...draft });
            setHistory("");
            void report.refetch();
          }}
        >
          <label>
            Dari (WITA)
            <input
              required
              type="date"
              max={draft.end}
              value={draft.start}
              onChange={(e) => field("start", e.target.value)}
            />
          </label>
          <label>
            Sampai (WITA)
            <input
              required
              type="date"
              min={draft.start}
              value={draft.end}
              onChange={(e) => field("end", e.target.value)}
            />
          </label>
          <label>
            Pelajaran
            <select
              value={draft.subject}
              onChange={(e) => field("subject", e.target.value)}
            >
              <option value="">Semua pelajaran</option>
              {catalog.data?.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Pengajar
            <select
              value={draft.teacher}
              onChange={(e) => field("teacher", e.target.value)}
            >
              <option value="">Semua pengajar</option>
              {catalog.data?.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nama siswa
            <input
              value={draft.student}
              onChange={(e) => field("student", e.target.value)}
            />
          </label>
          <Button className="border-transparent bg-green-600 text-white shadow-sm hover:bg-green-700">Tampilkan Rekap</Button>
        </form>
      </div>
      <div className="att-panel">
        <h2>
          {filters.start} — {filters.end} WITA
        </h2>
        <p>{caption}</p>
        {report.isError ? (
          <p role="alert">Rekap gagal dimuat.</p>
        ) : report.isLoading ? (
          <p>Memuat rekap…</p>
        ) : (
          <>
            <div className="att-row">
              <strong>
                {total.unique} siswa unik hadir · {total.count} kehadiran
                pelajaran
              </strong>
              <div className="att-tools">
                <Button
                  disabled={busy || !meetings.length}
                  className="border-transparent bg-green-600 text-white shadow-sm hover:bg-green-700"
                  onClick={() =>
                    void run(async () => {
                      await downloadAttendanceSummaryImage(
                        meetings,
                        filters,
                        caption,
                      );
                      toast.success("Gambar rekap absensi berhasil diunduh.");
                    })
                  }
                >
                  <Download aria-hidden="true" size={16} />
                  Unduh Gambar
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !meetings.length}
                  onClick={() =>
                    void run(() =>
                      downloadSpreadsheet(meetings, filters, caption),
                    )
                  }
                >
                  Ekspor Excel
                </Button>
                <Button
                  disabled={busy || !meetings.length}
                  onClick={() =>
                    void run(() => downloadReport(meetings, filters, caption))
                  }
                >
                  Unduh PDF
                </Button>
              </div>
            </div>
            {!meetings.length && <p>Belum ada pertemuan sesuai filter.</p>}
            {meetings.map((m) => (
              <article key={m.id} className="py-3">
                <h2>
                  {m.subjectName} · {m.date}
                </h2>
                <p>{sessionCounts(m, filters.teacher)}</p>
                <p>{statusCounts(m)}</p>
                <details>
                  <summary>Lihat detail</summary>
                  {m.sessions.map((s) => (
                    <p key={s.slot}>
                      {slotName(s.slot)} · {s.teacherName} · Disimpan oleh{" "}
                      {s.actorName} pada {timeWita(s.savedAt)}
                    </p>
                  ))}
                  <div className="att-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Nama</th>
                          <th>Status</th>
                          <th>Sesi</th>
                          <th>Keterangan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {m.entries.map((e) => (
                          <tr key={e.studentId}>
                            <td>{e.name}</td>
                            <td>{e.status}</td>
                            <td>{e.slot !== null ? slotName(e.slot) : "—"}</td>
                            <td>{e.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setHistory(history === m.id ? "" : m.id)}
                  >
                    Riwayat koreksi
                  </Button>
                  {history === m.id && <History id={m.id} />}
                </details>
              </article>
            ))}
          </>
        )}
      </div>
    </Shell>
  );
}
