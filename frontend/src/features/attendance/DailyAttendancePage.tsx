import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiDelete, apiGet } from "@/lib/api";
import { downloadDailyAttendanceImage } from "./imageExport";
import {
  dateWita,
  root,
  shiftDay,
  slotName,
  useTask,
  type Meeting,
} from "./shared";
import { Shell } from "./Shell";

const meetingDateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

function AttendanceDetails({ id }: { id: string }) {
  const { busy, run } = useTask();
  const detail = useQuery({
    queryKey: ["attendance-meeting", id],
    queryFn: () => apiGet<Meeting>(root + "/meetings/" + id),
  });
  if (detail.isError)
    return (
      <p role="alert">
        Daftar siswa gagal dimuat.{" "}
        <button onClick={() => void detail.refetch()}>Coba lagi</button>
      </p>
    );
  if (!detail.data) return <p role="status">Memuat daftar siswa…</p>;
  const meeting = detail.data;
  const { sessions, entries, combined } = meeting;
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {(combined ? [0] : [1, 2]).map((slot) => {
            const session = sessions.find((s) => s.slot === slot);
            return (
              <p key={slot}>
                <strong>{slotName(slot)}</strong> ·{" "}
                {(session ?? sessions[0]) &&
                  (session ?? sessions[0]).teacherName + " · "}
                {session ? "Tersimpan" : "Belum disimpan"}
              </p>
            );
          })}
        </div>
        <Button
          size="sm"
          disabled={busy || sessions.length === 0}
          variant="success"
          onClick={() =>
            void run(async () => {
              await downloadDailyAttendanceImage(meeting);
              toast.success("Gambar absensi harian berhasil diunduh.");
            })
          }
        >
          <Download aria-hidden="true" size={16} />
          {busy ? "Menyiapkan gambar…" : "Unduh Gambar"}
        </Button>
      </div>
      <div className="att-scroll">
        <table className="att-details-table" aria-label="Daftar absensi siswa">
          <thead>
            <tr>
              <th scope="col">No.</th>
              <th>Nama siswa</th>
              <th>Kehadiran</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, index) => (
              <tr key={e.studentId}>
                <td className="tabular-nums">{index + 1}</td>
                <td>{e.name}</td>
                <td>
                  {e.status === "Alpa" ? "Tidak hadir" : e.status}
                  {e.slot !== null && " · " + slotName(e.slot)}
                </td>
                <td data-label="Keterangan">{e.note || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DailyAttendancePage() {
  const client = useQueryClient();
  const { busy, run } = useTask();
  const [date, setDate] = useState(dateWita);
  const [opened, setOpened] = useState<string | null>(null);
  const meetings = useQuery({
    queryKey: ["attendance-date", date],
    queryFn: () =>
      apiGet<Pick<Meeting, "id" | "date" | "subjectName" | "closed" | "version">[]>(
        root + "/meetings",
        { params: { date } },
      ),
  });
  function selectDate(value: string) {
    if (!value) return;
    setDate(value);
    setOpened(null);
  }
  return (
    <Shell title="Absensi Harian">
      <div className="att-panel att-daily-filters">
        <div className="att-tools">
          <Button
            variant="outline"
            aria-label="Hari sebelumnya"
            onClick={() => selectDate(shiftDay(date, -1))}
          >
            ‹
          </Button>
          <label>
            Tanggal WITA
            <input
              type="date"
              value={date}
              onChange={(e) => selectDate(e.target.value)}
            />
          </label>
          <Button
            variant="outline"
            aria-label="Hari berikutnya"
            onClick={() => selectDate(shiftDay(date, 1))}
          >
            ›
          </Button>
          <Button variant="outline" onClick={() => selectDate(dateWita())}>
            Hari ini
          </Button>
        </div>
      </div>
      <div className="att-panel">
        <h2>Daftar absensi per pelajaran</h2>
        {meetings.isError ? (
          <p role="alert">
            Daftar absensi gagal dimuat.{" "}
            <button onClick={() => void meetings.refetch()}>Coba lagi</button>
          </p>
        ) : !meetings.data ? (
          <p role="status">Memuat absensi…</p>
        ) : !meetings.data.length ? (
          <p>Belum ada absensi pada tanggal ini.</p>
        ) : (
          meetings.data.map((m) => (
            <section key={m.id} className="att-daily-subject">
              <div className="att-row">
                <div>
                  <strong>{m.subjectName}</strong>
                  <small>
                    <time dateTime={m.date}>
                      {meetingDateFormat.format(new Date(m.date + "T00:00:00+08:00"))}
                    </time>
                    {" · "}{m.closed ? "Ditutup" : "Terbuka"}
                  </small>
                </div>
                <div className="att-daily-actions">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`${opened === m.id ? "Tutup" : "Lihat"} daftar ${m.subjectName}`}
                    aria-expanded={opened === m.id}
                    onClick={() => setOpened(opened === m.id ? null : m.id)}
                  >
                    {opened === m.id ? "Tutup" : "Lihat"}<span className="hidden sm:inline">daftar</span>
                  </Button>
                  <Button asChild size="sm">
                    <Link to={`../absensi/edit/${encodeURIComponent(m.id)}`} aria-label={`Edit daftar ${m.subjectName}`}>
                      Edit<span className="hidden sm:inline">daftar</span>
                    </Link>
                  </Button>
                  <Button
                    aria-label={`Hapus daftar ${m.subjectName}`}
                    variant="destructive"
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      if (
                        !window.confirm(
                          `Hapus daftar absensi ${m.subjectName} tanggal ${date} WITA? Seluruh sesi, catatan kehadiran siswa, dan riwayat perubahan pertemuan ini akan dihapus permanen.`,
                        )
                      )
                        return;
                      void run(async () => {
                        try {
                          await apiDelete(root + "/meetings/" + m.id, {
                            data: { version: m.version },
                          });
                          setOpened((current) =>
                            current === m.id ? null : current,
                          );
                          await client.invalidateQueries({
                            queryKey: ["attendance-report"],
                          });
                          await client.invalidateQueries({
                            queryKey: ["attendance-students"],
                          });
                          toast.success("Daftar absensi dihapus.");
                        } finally {
                          await client.invalidateQueries({
                            queryKey: ["attendance-date", date],
                          });
                        }
                      });
                    }}
                  >
                    Hapus<span className="hidden sm:inline">daftar</span>
                  </Button>
                </div>
              </div>
              {opened === m.id && (
                <AttendanceDetails id={m.id} />
              )}
            </section>
          ))
        )}
      </div>
    </Shell>
  );
}
