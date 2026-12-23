import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import {
  Trophy, ShieldCheck, Radio,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Pencil,
  RefreshCw,
  Save,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  dateWita,
  root,
  shiftDay,
  slotName,
  timeWita,
  useCatalog,
  useTask,
  type Entry,
  type Meeting,
} from "./shared";
import { Shell } from "./Shell";

export function EditAttendancePage({ admin = false }: { admin?: boolean }) {
  const { id } = useParams();
  const detail = useQuery({
    queryKey: ["attendance-meeting", id],
    queryFn: () => apiGet<Meeting>(root + "/meetings/" + encodeURIComponent(id!)),
  });
  if (detail.data) return <AttendancePage key={id} admin={admin} initialMeeting={detail.data} />;
  return <Shell title="Edit daftar absensi">
    {detail.isError ? <p role="alert">Daftar gagal dimuat. <button onClick={() => void detail.refetch()}>Coba lagi</button></p> : <p role="status">Memuat daftar absensi…</p>}
    <Link to={admin ? "/admin/absensi/harian" : "/mentor/absensi/harian"}>Kembali ke Absensi Harian</Link>
  </Shell>;
}

export function AttendancePage({ admin = false, dashboard = false, initialMeeting }: { admin?: boolean; dashboard?: boolean; initialMeeting?: Meeting }) {
  const [date, setDate] = useState(() => initialMeeting?.date ?? dateWita());
  const [subject, setSubject] = useState(initialMeeting?.subjectId ?? "");
  const [meeting, setMeeting] = useState<Meeting | undefined>(initialMeeting);
  const [slot, setSlot] = useState(initialMeeting?.combined ? 0 : 1);
  const teacherSelect = useRef<HTMLSelectElement>(null);
  const [teacher, setTeacher] = useState(initialMeeting?.sessions[0]?.teacherId ?? "");
  const [changes, setChanges] = useState<Record<string, Entry>>({});
  const [editingStudent, setEditingStudent] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [review, setReview] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const reviewPanel = useRef<HTMLDivElement>(null);
  const roster = useRef<HTMLDivElement>(null);
  const scrollBeforeReview = useRef<{ main: number; list: number } | null>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const meetingId = meeting?.id;
  useLayoutEffect(() => {
    workspace.current?.closest("main")?.scrollTo({ top: 0, behavior: "instant" });
  }, [meetingId]);
  useLayoutEffect(() => {
    const main = workspace.current?.closest("main");
    const list = roster.current;
    if (!main || !list) return;
    if (review && reviewPanel.current) {
      const panel = reviewPanel.current;
      panel.focus({ preventScroll: true });
      const top = panel.getBoundingClientRect().top;
      const bounds = main.getBoundingClientRect();
      if (top < bounds.top || top > bounds.bottom - 160) {
        panel.scrollIntoView({ block: "start", behavior: "instant" });
      }
    } else if (scrollBeforeReview.current) {
      main.scrollTop = scrollBeforeReview.current.main;
      list.scrollTop = scrollBeforeReview.current.list;
      scrollBeforeReview.current = null;
    }
  }, [review]);
  const [search, setSearch] = useState("");
  const catalog = useCatalog();
  const existing = useQuery({
    queryKey: ["attendance-date", date],
    queryFn: () => apiGet<Array<Pick<Meeting, "id" | "subjectId" | "subjectName" | "combined"> & { sessions: { slot: number }[]; _count: { entries: number } }>>(root + "/meetings", { params: { date } }),
  });
  const { busy, run } = useTask();
  const session = meeting?.sessions.find((s) => s.slot === slot);
  const assigned = meeting?.sessions[0];
  const saveLabel = session
    ? "Simpan Perubahan"
    : "Simpan Absensi " + slotName(slot);
  const dirty =
    Object.keys(changes).length > 0 ||
    (!!meeting && teacher !== (assigned?.teacherId ?? ""));
  const editable = !!meeting && (!meeting.closed || editing);
  const latest = useQuery({
    queryKey: ["attendance-meeting", meeting?.id],
    queryFn: () => apiGet<Meeting>(root + "/meetings/" + meeting!.id),
    enabled: !!meeting && !dirty && !editing && !busy,
    refetchInterval: 15000,
  });
  const fresh = latest.data;
  if (
    meeting && fresh && fresh.id === meeting.id &&
    fresh.version > meeting.version && !dirty && !editing && !busy
  ) {
    setMeeting(fresh);
    setTeacher(fresh.sessions[0]?.teacherId ?? "");
  }

  const mustSave = dirty || editing;
  const setNavigationSaveLabel = useOutletContext<(label: string) => void>();
  useLayoutEffect(() => {
    setNavigationSaveLabel(mustSave ? saveLabel : "");
    return () => setNavigationSaveLabel("");
  }, [mustSave, saveLabel, setNavigationSaveLabel]);

  function permit() {
    if (!mustSave) return true;
    toast.warning(`Klik “${saveLabel}” sebelum mengganti daftar absensi.`);
    return false;
  }
  useEffect(() => {
    if (!mustSave) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", unload);
    return () => window.removeEventListener("beforeunload", unload);
  }, [mustSave]);
  function reset() {
    setMeeting(undefined);
    setTeacher("");
    setEditingStudent(null);
    setChanges({});
    setReview(false);
    setEditing(false);
  }
  function load(m: Meeting, n: number) {
    setMeeting(m);
    setSlot(n);
    setTeacher(m.sessions[0]?.teacherId ?? "");
    setEditingStudent(null);
    setChanges({});
    setEditing(false);
    setReview(false);
    setSearch("");
  }
  function changeDate(value: string) {
    if (value && permit()) {
      reset();
      setDate(value);
    }
  }
  const subjects = new Map(
    (catalog.data?.subjects ?? [])
      .filter((s) => s.active)
      .map((s) => [s.id, s.name]),
  );
  for (const m of existing.data ?? []) subjects.set(m.subjectId, m.subjectName);
  const teachers = (catalog.data?.teachers ?? []).filter((t) => t.active);
  const rows = (meeting?.entries ?? []).map((e) => changes[e.studentId] ?? e);
  const nameFilter = search.trim().toLocaleLowerCase();
  function canEditAttendance() {
    if (teacher) return true;
    toast.warning("Pilih nama mentor terlebih dahulu sebelum mengedit absensi.", {
      id: "attendance-select-mentor",
    });
    teacherSelect.current?.focus();
    return false;
  }
  function update(row: Entry, values: Partial<Entry>) {
    if (!canEditAttendance()) return;
    setChanges((prev) => ({ ...prev, [row.studentId]: { ...row, ...values } }));
  }
  const pendingRows = rows.flatMap((row, index) =>
    row.status === "Belum diabsen" || row.status === "Tidak hadir Sesi 1"
      ? [{ ...row, number: index + 1 }]
      : [],
  );
  const pending = pendingRows.length;
  async function open() {
    const m = await apiPost<Meeting>(root + "/meetings", {
      subjectId: subject,
      date,
    });
    load(m, m.combined ? 0 : 1);
    setShowFilters(false);
    void existing.refetch();
  }
  async function save() {
    if (!meeting) return;
    if (!teacher) {
      teacherSelect.current?.focus();
      const refreshed = await catalog.refetch();
      toast.error(
        refreshed.isError
          ? "Daftar pengajar gagal dimuat. Coba lagi."
          : refreshed.data?.teachers.some((t) => t.active)
            ? "Pilih nama pengajar sebelum menyimpan absensi."
            : "Belum ada pengajar aktif. Admin dapat menambahkannya di Data Mentor Absensi.",
      );
      return;
    }
    const m = await apiPut<Meeting>(
      root + "/meetings/" + meeting.id + "/session",
      {
        version: meeting.version,
        slot,
        teacherId: teacher,
        changes: Object.values(changes),
      },
    );
    load(m, slot);
    void existing.refetch();
    toast.success(slotName(slot) + " tersimpan");
  }
  return (
    <Shell
      compact={!!meeting}
      title={initialMeeting ? "Edit daftar absensi" : dashboard && !meeting ? "Dashboard Mentor" : "Isi Absensi"}
      description={dashboard && !meeting ? new Date().toLocaleDateString("id-ID", { dateStyle: "full", timeZone: "Asia/Makassar" }) + " · WITA" : undefined}
      action={(admin || meeting) && <>
        {meeting && !initialMeeting && (
          <Button
            variant="outline"
            size="sm"
            aria-expanded={showFilters}
            aria-controls="attendance-filters"
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? "Tutup pengaturan" : "Ubah jadwal"}
          </Button>
        )}
        {initialMeeting ? (
          <Button asChild variant="outline" size="sm">
            <Link to={admin ? "/admin/absensi/harian" : "/mentor/absensi/harian"}>
              <ChevronLeft size={16} /> Absensi Harian
            </Link>
          </Button>
        ) : dashboard && meeting ? (
          <Button variant="outline" size="sm" onClick={() => {
            if (permit()) { reset(); void existing.refetch(); }
          }}>Dashboard</Button>
        ) : admin && (
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/absensi/rekap">Rekap Absensi</Link>
          </Button>
        )}
      </>}
    >
      {!initialMeeting && <div hidden={!!meeting && !showFilters} className="att-panel att-entry">
        {dashboard && !meeting && <h2 className="mb-4">Isi Absensi</h2>}
        <fieldset
          id="attendance-filters"
          disabled={busy}
          className="att-tools att-filters"
        >
          {dashboard && !meeting ? (
            <label>Tanggal WITA
              <input type="date" value={date} onChange={(e) => changeDate(e.target.value)} />
            </label>
          ) : <div className="att-date-controls">
            <label htmlFor="attendance-date">Tanggal WITA</label>
            <Button
              variant="outline"
              aria-label="Hari sebelumnya"
              onClick={() => changeDate(shiftDay(date, -1))}
            >
              <ChevronLeft aria-hidden="true" size={18} />
            </Button>
            <input
              id="attendance-date"
              type="date"
              value={date}
              onChange={(e) => changeDate(e.target.value)}
            />
            <Button
              variant="outline"
              aria-label="Hari berikutnya"
              onClick={() => changeDate(shiftDay(date, 1))}
            >
              <ChevronRight aria-hidden="true" size={18} />
            </Button>
            <Button variant="outline" onClick={() => changeDate(dateWita())}>
              Hari ini
            </Button>
          </div>}
          <label>
            Mata pelajaran
            <select
              value={subject}
              onChange={(e) => {
                if (permit()) {
                  reset();
                  setSubject(e.target.value);
                }
              }}
            >
              <option value="">Pilih pelajaran</option>
              {Array.from(subjects, ([id, n]) => (
                <option key={id} value={id}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant={meeting ? "outline" : "primary"}
            disabled={!subjects.has(subject)}
            onClick={() => {
              if (permit()) void run(open);
            }}
          >
            {meeting && <RefreshCw aria-hidden="true" size={16} />}
            {meeting ? "Muat ulang" : "Buka daftar hadir"}
          </Button>
        </fieldset>
        {date !== dateWita() && (!meeting || showFilters) && (
          <small>Tanggal yang dipilih berbeda dari hari ini.</small>
        )}
        {(catalog.isError || existing.isError) && (
          <p role="alert">
            Daftar pelajaran gagal dimuat.{" "}
            <button
              onClick={() => {
                void catalog.refetch();
                void existing.refetch();
              }}
            >
              Coba lagi
            </button>
          </p>
        )}
      </div>}
      {dashboard && !meeting && (
        <>
          <section className="att-panel">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2>{date === dateWita() ? "Absensi hari ini" : "Absensi tanggal pilihan"}</h2>
              <Link className="text-sm font-semibold text-blue-700" to="/mentor/absensi/harian">Lihat semua</Link>
            </div>
            {existing.isLoading && <p>Memuat absensi…</p>}
            {existing.isSuccess && existing.data.length === 0 && <p>Belum ada daftar absensi pada tanggal ini.</p>}
            <ul className="att-summary-list">
              {existing.data?.map(m => {
                const slots = m.combined ? [0] : [1, 2];
                const saved = slots.filter(slot => m.sessions.some(s => s.slot === slot));
                const complete = saved.length === slots.length;
                const status = complete ? "Tersimpan" : saved.length ? "1 dari 2 tersimpan" : "Belum disimpan";
                return (
                  <li key={m.id}>
                    <div className="min-w-0 break-words">
                      <strong>{m.subjectName}</strong>
                      <p className="text-sm">{m.combined ? "Sesi Gabungan" : "Sesi 1 dan 2"}</p>
                      {!complete && saved.length > 0 && <small>{slotName(saved[0])} sudah disimpan</small>}
                    </div>
                    <div className="grid justify-items-end gap-1 text-right">
                      <span className={complete ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900"}>{status}</span>
                      <small className="text-xs text-slate-600">
                        {m._count.entries === 0 ? "Lengkap" : `${m._count.entries} siswa belum diabsen`}
                      </small>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          <div className="grid gap-3 sm:grid-cols-3">
            {([{label:"Ranking Siswa", path:"ranking", Icon:Trophy}, {label:"Kontrol Ujian", path:"exam-control", Icon:ShieldCheck}, {label:"Mulai Quiz", path:"live-quiz", Icon:Radio}]).map(({label,path,Icon}) => <Link key={path} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 font-semibold hover:bg-blue-50" to={"/mentor/" + path}><Icon size={20}/>{label}<ChevronRight className="ml-auto" size={16}/></Link>)}
          </div>
        </>
      )}
      {meeting && (
        <div ref={workspace} className="att-panel att-entry att-workspace">
          <h2>
            {meeting.subjectName} ·{" "}
            {new Intl.DateTimeFormat("id-ID", {
              dateStyle: "long",
              timeZone: "Asia/Makassar",
            }).format(new Date(meeting.date + "T00:00:00+08:00"))}{" "}
            {meeting.closed && "· Ditutup"}
            {meeting.combined && (
              <span className="att-combined-label">{slotName(0)}</span>
            )}
          </h2>
          <fieldset disabled={busy} className="att-tools att-session-tools">
            {!meeting.combined && (
              <div
                className="att-session-switch"
                role="group"
                aria-label="Sesi absensi"
              >
                {[1, 2].map((n) => (
                  <Button
                    key={n}
                    aria-pressed={n === slot}
                    variant={n === slot ? "primary" : "outline"}
                    onClick={() => {
                      if (n === slot) return;
                      if (mustSave) {
                        toast.warning(
                          `Klik “${saveLabel}” sebelum berpindah ke ${slotName(n)}.`,
                        );
                        return;
                      }
                      load(meeting, n);
                    }}
                  >
                    {slotName(n)}
                  </Button>
                ))}
              </div>
            )}
            <div className="att-teacher">
              <label>
                <span>Nama pengajar{!teacher && <span className="att-required-mark" aria-hidden="true"> *</span>}</span>
                <select
                  ref={teacherSelect}
                  required
                  aria-invalid={!teacher}
                  aria-describedby={editable && !teacher ? "mentor-required-hint" : undefined}
                  disabled={!editable || !!assigned}
                  value={teacher}
                  onChange={(e) => {
                    setTeacher(e.target.value);
                    if (!e.target.value) setEditingStudent(null);
                    else toast.dismiss("attendance-select-mentor");
                  }}
                >
                  <option value="">Pilih mentor</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                  {assigned &&
                    !teachers.some((t) => t.id === assigned.teacherId) && (
                      <option value={assigned.teacherId}>
                        {assigned.teacherName}
                      </option>
                    )}
                </select>
              </label>
              {editable && !teacher && (
                <p id="mentor-required-hint" className="text-sm" role="status">
                  {teachers.length
                    ? "Pilih mentor untuk mengisi atau mengedit absensi."
                    : "Belum ada pengajar aktif. Tambahkan melalui menu admin Data Mentor Absensi."}
                </p>
              )}
            </div>
            <label className="att-search">
              Cari siswa
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </fieldset>
          <div
            ref={roster}
            hidden={review}
            className="att-roster"
            role="region"
            aria-label="Daftar hadir siswa"
            tabIndex={0}
          >
            <fieldset disabled={busy}>
              {nameFilter && !rows.some((row) => row.name.toLocaleLowerCase().includes(nameFilter)) && (
                <p role="status" className="py-4 text-center text-sm">Nama siswa tidak ditemukan.</p>
              )}
              {rows.map((row, index) => {
                if (!row.name.toLocaleLowerCase().includes(nameFilter))
                  return null;
                const attended = row.status === "Hadir";
                const absenceStatus =
                  slot === 1 ? "Tidak hadir Sesi 1" : "Alpa";
                const absent =
                  row.status === absenceStatus || row.status === "Alpa";
                const izin = row.status === "Izin";
                const sakit = row.status === "Sakit";
                const recorded = attended || absent || izin || sakit;
                return (
                  <div
                    className={
                      "att-row" +
                      (attended
                        ? " att-attended"
                        : absent
                          ? " att-marked-absent"
                          : izin
                            ? " att-marked-izin"
                            : sakit
                              ? " att-marked-sakit"
                              : "")
                    }
                    key={row.studentId}
                  >
                    <div>
                      <strong>
                        <span className="tabular-nums">{index + 1}. </span>
                        {row.name}
                      </strong>
                      <small
                        className={row.status === "Hadir" ? "att-mark" : ""}
                      >
                        {row.status === "Alpa" ? "Tidak hadir" : row.status}
                        {row.slot !== null ? " · " + slotName(row.slot) : ""}
                        {row.note ? " · " + row.note : ""}
                      </small>
                    </div>
                    {editingStudent === row.studentId ? (
                      <div className="att-tools">
                        <label>
                          Kehadiran
                          <select
                            value={
                              row.status === "Hadir"
                                ? String(row.slot)
                                : row.status
                            }
                            onChange={(e) => {
                              const value = e.target.value;
                              if (
                                value === "0" ||
                                value === "1" ||
                                value === "2"
                              )
                                update(row, {
                                  status: "Hadir",
                                  slot: Number(value),
                                });
                              else if (
                                value === "Belum diabsen" ||
                                value === "Tidak hadir Sesi 1" ||
                                value === "Alpa" ||
                                value === "Izin" ||
                                value === "Sakit"
                              )
                                update(row, { status: value, slot: null });
                            }}
                          >
                            {(meeting.combined ? [0] : [1, 2]).map((n) => (
                              <option key={n} value={n}>
                                Hadir di {slotName(n)}
                              </option>
                            ))}
                            <option
                              value={row.status === "Alpa" ? "Alpa" : absenceStatus}
                            >
                              Tidak hadir
                            </option>
                            <option>Izin</option>
                            <option>Sakit</option>
                            <option>Belum diabsen</option>
                          </select>
                        </label>
                        <label>
                          Keterangan
                          <input
                            maxLength={190}
                            value={row.note}
                            onChange={(e) =>
                              update(row, { note: e.target.value })
                            }
                          />
                        </label>
                        <Button
                          size="sm"
                          onClick={() => setEditingStudent(null)}
                        >
                          Selesai
                        </Button>
                      </div>
                    ) : recorded ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (!canEditAttendance()) return;
                          setEditing(true);
                          setEditingStudent(row.studentId);
                        }}
                      >
                        <Pencil aria-hidden="true" size={14} /> Edit
                      </Button>
                    ) : (
                      editable && (
                        <div className="att-tools">
                          <Button
                            size="sm"
                            variant="plain"
                            className="att-action att-present"
                            onClick={() =>
                              update(row, { status: "Hadir", slot })
                            }
                          >
                            Hadir
                          </Button>
                          <Button
                            size="sm"
                            variant="plain"
                            className="att-action att-absent"
                            onClick={() =>
                              update(row, {
                                status: absenceStatus,
                                slot: null,
                              })
                            }
                          >
                            Tidak hadir
                          </Button>
                          <details key={teacher ? "assigned" : "unassigned"} inert={busy}>
                            <summary className="att-action att-more" onClick={(event) => {
                              if (!canEditAttendance()) event.preventDefault();
                            }}>
                              Lainnya
                            </summary>
                            <div className="att-tools">
                              {(["Izin", "Sakit"] as const).map((status) => (
                                <Button
                                  key={status}
                                  size="sm"
                                  variant="plain"
                                  className={
                                    status === "Izin"
                                      ? "att-action att-permission"
                                      : "att-action att-sick"
                                  }
                                  aria-pressed={row.status === status}
                                  onClick={() =>
                                    update(row, { status, slot: null })
                                  }
                                >
                                  {status}
                                </Button>
                              ))}
                              <Button
                                size="sm"
                                variant="plain"
                                className="att-action att-reset"
                                onClick={() =>
                                  update(row, {
                                    status: "Belum diabsen",
                                    slot: null,
                                  })
                                }
                              >
                                Batalkan pencatatan
                              </Button>
                            </div>
                            <label>
                              Keterangan
                              <input
                                maxLength={190}
                                value={row.note}
                                onChange={(e) =>
                                  update(row, { note: e.target.value })
                                }
                              />
                            </label>
                          </details>
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </fieldset>
          </div>
          {review && (
            <div ref={reviewPanel} tabIndex={-1} className="att-review">
              <h3 className="font-bold">Tinjau Absensi</h3>
              <p>
                {dirty && "Pratinjau perubahan yang belum disimpan · "}
                {rows.filter((row) => row.status === "Hadir").length} hadir ·{" "}
                {pending} siswa belum diabsen · {meeting.sessions.length} sesi
                tersimpan
              </p>
              {pending > 0 && (
                <ol className="att-pending-list" aria-label="Siswa belum diabsen">
                  {pendingRows.map((row) => (
                    <li key={row.studentId} value={row.number}>{row.name}</li>
                  ))}
                </ol>
              )}
              <Button
                disabled={
                  busy ||
                  dirty ||
                  pending > 0 ||
                  meeting.sessions.length !== (meeting.combined ? 1 : 2)
                }
                onClick={() =>
                  void run(async () => {
                    load(
                      await apiPost<Meeting>(
                        root + "/meetings/" + meeting.id + "/close",
                        { version: meeting.version },
                      ),
                      slot,
                    );
                    toast.success("Pertemuan ditutup");
                  })
                }
              >
                Tutup Absensi
              </Button>
            </div>
          )}
          <div className="att-tools att-footer">
            <p className="att-save-status" role="status">
              <span className="sm:hidden">
                {dirty
                  ? "Perubahan belum disimpan"
                  : session
                    ? "Tersimpan"
                    : "Belum disimpan"}
              </span>
              <span className="hidden sm:inline">
                {session
                  ? slotName(slot) +
                    " tersimpan pada " +
                    timeWita(session.savedAt) +
                    " oleh " +
                    session.actorName
                  : slotName(slot) + " belum disimpan"}
                {dirty && " · Perubahan belum disimpan"}
              </span>
            </p>
            {!meeting.closed && (
              <Button
                variant="outline"
                aria-label={review ? "Kembali ke daftar" : "Tinjau Absensi"}
                disabled={busy}
                aria-expanded={review}
                onClick={() => {
                  if (!review && roster.current) {
                    scrollBeforeReview.current = {
                      main: roster.current.closest("main")?.scrollTop ?? 0,
                      list: roster.current.scrollTop,
                    };
                  }
                  setReview(!review);
                }}
              >
                {review ? <><ChevronLeft size={16} /> Kembali</> : (
                  <><ListChecks aria-hidden="true" size={16} /> Tinjau<span className="hidden sm:inline">Absensi</span></>
                )}
              </Button>
            )}
            {editable && (!session || dirty || editing) ? (
              <Button
                aria-label={saveLabel}
                disabled={busy}
                onClick={() => void (teacher ? run(save) : save())}
              >
                <Save aria-hidden="true" size={16} />{" "}
                <span className="hidden sm:inline">{saveLabel}</span>
                <span className="sm:hidden">Simpan</span>
              </Button>
            ) : (
              <Button disabled={busy} onClick={() => {
                if (canEditAttendance()) setEditing(true);
              }}>
                <Pencil aria-hidden="true" size={16} /> Edit<span className="hidden sm:inline">Absensi</span>
              </Button>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}
