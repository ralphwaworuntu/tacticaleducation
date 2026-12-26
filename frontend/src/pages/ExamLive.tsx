import { useEffect, useState, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { apiGet, apiPost, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { CermatIcon, isCermatIconKey } from "@/components/dashboard/CermatIcon";
import { usePackages } from "./useLivePackages";
import { LiveFlag } from "./LiveFlag";
import "./exam-live.css";

type Entry = {
  previousSessions?: number[];
  name: string;
  userId: string;
  status: string;
  started: string | null;
  finished: string | null;
  score: number | null;
  answered: number;
  correct: number;
};
type Room = {
  reviewBlocked: boolean;
  sessionNumber: number;
  releasedAt: string | null;
  id: string;
  title: string;
  tutor: string;
  subject: string;
  scheduled: string;
  started: string | null;
  deadline: string | null;
  closed: string | null;
  total: number;
  seconds: number;
  entries: Entry[];
  _count: { entries: number };
};
type Detail = Room & {
  nextRoom?: { id: string; sessionNumber: number } | null;
  mine: Entry | null;
  now: number;
  ranking: { name: string; score: number; me: boolean }[];
};
type Paper = {
  version: number;
  answers: Record<number, number[]>;
  questions: {
    prompt: string;
    tokens?: string[];
    imageUrl?: string;
    explanation?: string;
    explanationImageUrl?: string;
    multipleCorrect: boolean;
    options: { label: string; isCorrect?: boolean; imageUrl?: string }[];
  }[];
};
const endpoint = "/exam-live/rooms";
const date = (s: string) =>
  new Date(s).toLocaleString("id-ID", {
    timeZone: "Asia/Makassar",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " WITA";
const clock = (s: number) =>
  [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const state = (r: Room, now = Date.now()) =>
  r.closed
    ? "Ditutup"
    : !r.started
      ? "Pendaftaran dibuka"
      : Date.parse(r.deadline!) <= now
        ? "Waktu habis"
        : "Berlangsung";
const status = (e?: Entry) =>
  !e
    ? "Belum mendaftar"
    : e.finished
      ? "Selesai"
      : e.started
        ? "Mengerjakan"
        : e.status === "approved"
          ? "Disetujui"
          : e.status === "pending"
            ? "Menunggu persetujuan"
            : "Ditolak";
const err = (e: unknown) =>
  getApiErrorMessage(e, "Koneksi terganggu. Coba lagi.");
export default function ExamLive({ monitor = false }: { monitor?: boolean }) {
  const { user } = useAuth();
  const { id } = useParams();
  const admin = user?.role === "ADMIN",
    staff = admin || user?.role === "MENTOR";
  const base = (admin ? "/admin" : staff ? "/mentor" : "/app") + "/exam-live";
  return (
    <div className={monitor ? "tel screen" : "tel"}>
      {id ? (
        <Session key={id} {...{ id, admin, staff, monitor, base }} />
      ) : (
        <Home {...{ admin, staff, base }} />
      )}
    </div>
  );
}
function sessionTitle(r: Room) {
  return r.title + " · Sesi " + r.sessionNumber;
}
function Home({
  admin,
  staff,
  base,
}: {
  admin: boolean;
  staff: boolean;
  base: string;
}) {
  const { user } = useAuth();
  const rooms = useQuery({
    queryKey: ["tel", user?.id],
    queryFn: () => apiGet<Room[]>(endpoint),
    refetchInterval: 5000,
  });
  const pkgs = usePackages(staff);
  const [params] = useSearchParams();
  const preset = staff ? (params.get("package") ?? "") : "";
  const [tab, set] = useState(preset ? 2 : 0),
    [pkg, pick] = useState(preset),
    [filter, search] = useState("");
  const [initialTime, setInitialTime] = useState(Date.now);
  const openTab = (next: number) => {
    if (staff && (next === 2 || next === 3)) {
      setInitialTime(Date.now);
      void pkgs.refetch();
    }
    set(next);
  };
  const nav = useNavigate();
  const create = useMutation({
    mutationFn: (v: Record<string, unknown>) => apiPost<Room>(endpoint, v),
    onSuccess: (r) => nav(base + "/" + r.id),
  });
  const activePackages = pkgs.data?.filter((p) => p.enabled) ?? [];
  const selected =
    !admin && staff && !pkg && activePackages.length === 1
      ? activePackages[0]
      : activePackages.find((p) => p.id === pkg);
  const witaInput = (ms: number) =>
    new Date(ms + 28800000).toISOString().slice(0, 16);
  const opens = selected?.openAt ? Date.parse(selected.openAt) : 0;
  const closes = selected?.closeAt ? Date.parse(selected.closeAt) : Infinity;
  const issue =
    selected &&
    selected.available !== undefined &&
    selected.available < selected.total
      ? `Paket memerlukan ${selected.total} soal, baru tersedia ${selected.available}. Lengkapi bank soal atau ubah jumlah soal paket.`
      : closes <= initialTime
        ? "Jadwal paket sudah berakhir. Perbarui jadwal di pengaturan paket."
        : "";
  const all = rooms.data ?? [];
  const list = all.filter((r) =>
    tab === 0
      ? !r.closed
      : staff
        ? !!r.closed
        : tab === 1
          ? !!r.entries.length && !r.entries[0]?.finished
          : tab === 2
            ? r.entries[0]?.status === "approved" &&
              !r.entries[0]?.started &&
              !r.closed
            : r.entries[0]?.finished,
  );
  return (
    <>
      <header className="hero">
        <small>
          TACTICAL EDUCATION / {staff ? "KONTROL KELAS" : "RUANG SISWA"}
        </small>
        <h1>Tactical Exam Live</h1>
        <p>
          {all.filter((r) => !r.closed).length} sesi terbuka ·{" "}
          {
            all.filter(
              (r) => r.started && !r.closed && state(r) === "Berlangsung",
            ).length
          }{" "}
          sedang berlangsung
        </p>
      </header>
      <nav>
        {(staff
          ? [
              "Dashboard Live",
              "Riwayat Ujian",
              "＋ Buat Sesi",
              admin ? "Paket Soal" : "Paket Live",
            ]
          : ["Pilih Ujian", "Pengajuan Saya", "Ruang Tunggu", "Hasil Ujian"]
        ).map((x, i) => (
          <button
            key={x}
            className={tab === i ? "on" : ""}
            onClick={() => openTab(i)}
          >
            {x}
          </button>
        ))}
      </nav>
      {(rooms.error || pkgs.error) && (
        <p role="alert">{err(rooms.error || pkgs.error)}</p>
      )}
      {staff && tab === 2 ? (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              !selected ||
              issue ||
              pkgs.isFetching ||
              pkgs.error ||
              create.isPending
            )
              return;
            const f = new FormData(e.currentTarget);
            create.mutate({
              title: f.get("title"),
              packageId: selected.id,
              scheduled: new Date(f.get("when") + ":00+08:00").toISOString(),
              seconds: Math.round(Number(f.get("duration")) * 60),
            });
          }}
        >
          <h2>Buat sesi ujian</h2>
          <label>
            Paket soal
            <select
              required
              value={selected?.id ?? ""}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">Pilih paket live</option>
              {activePackages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.total} soal
                </option>
              ))}
            </select>
          </label>
          {pkgs.isLoading ? (
            <p>Memuat paket live…</p>
          ) : (
            !activePackages.length &&
            !pkgs.error && (
              <p>Admin perlu mengaktifkan Soal Live di menu Paket Soal.</p>
            )
          )}
          {selected && (
            <div
              key={JSON.stringify([
                selected.id,
                selected.title,
                selected.openAt,
                selected.closeAt,
                selected.seconds,
              ])}
              className="grid gap-4"
            >
              <div className="rounded-xl bg-blue-50 p-4 text-blue-950 dark:bg-blue-950 dark:text-blue-100">
                <strong>
                  {selected.total} soal · {selected.seconds / 60} menit
                </strong>
                {selected.title && (
                  <>
                    <p>
                      Buka:{" "}
                      {selected.openAt
                        ? date(selected.openAt)
                        : "Tanpa batas awal"}
                    </p>
                    <p>
                      Tutup:{" "}
                      {selected.closeAt
                        ? date(selected.closeAt)
                        : "Tanpa batas akhir"}
                    </p>
                  </>
                )}
              </div>
              {issue && <p role="alert">{issue}</p>}
              <label>
                Nama sesi
                <input
                  required
                  name="title"
                  defaultValue={(selected.title ?? selected.name).slice(0, 120)}
                  maxLength={120}
                />
              </label>
              <label>
                Jadwal mulai (WITA)
                <input
                  type="datetime-local"
                  required
                  name="when"
                  min={
                    opens
                      ? witaInput(Math.ceil(opens / 60000) * 60000)
                      : undefined
                  }
                  max={
                    Number.isFinite(closes) ? witaInput(closes - 1) : undefined
                  }
                  defaultValue={witaInput(
                    Math.max(initialTime, Math.ceil(opens / 60000) * 60000),
                  )}
                />
              </label>
              {selected.title ? (
                <input
                  type="hidden"
                  name="duration"
                  value={selected.seconds / 60}
                />
              ) : (
                <label>
                  Durasi dalam menit
                  <input
                    name="duration"
                    type="number"
                    min=".17"
                    max="1440"
                    step="any"
                    required
                    defaultValue={selected.seconds / 60}
                  />
                </label>
              )}
            </div>
          )}
          {create.error && <p role="alert">{err(create.error)}</p>}
          <button
            className="on"
            disabled={
              create.isPending ||
              pkgs.isFetching ||
              !!pkgs.error ||
              !selected ||
              !!issue
            }
          >
            Buat Sesi Ujian
          </button>
        </form>
      ) : staff && tab === 3 ? (
        <section className="panel">
          <h2>{admin ? "Pengaturan paket soal" : "Paket Live"}</h2>
          {admin ? (
            <p>
              Selama dicentang, paket hanya tersedia melalui sesi live. Hapus
              centang untuk mengembalikan akses reguler.
            </p>
          ) : (
            <p>
              {activePackages.length
                ? "Pilih Buat Sesi untuk menggunakan pengaturan paket dari Admin."
                : pkgs.isFetching
                  ? "Memuat paket live…"
                  : "Belum ada paket live dari Admin."}
            </p>
          )}
          <input
            aria-label="Cari paket"
            placeholder="Cari paket…"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          {(admin ? pkgs.data : activePackages)
            ?.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()))
            .map((p) => (
              <div className="row" key={p.id}>
                <strong>
                  {p.name} · {p.total} soal
                </strong>
                {admin ? (
                  <LiveFlag id={p.id} />
                ) : (
                  <button
                    type="button"
                    className="on"
                    onClick={() => {
                      pick(p.id);
                      openTab(2);
                    }}
                  >
                    Buat Sesi
                  </button>
                )}
              </div>
            ))}
        </section>
      ) : (
        <div className="tiles">
          {list.map((r) => (
            <article key={r.id} className="panel">
              <small>
                {state(r)}{" "}
                {staff
                  ? " · " + r._count.entries + " pengajuan"
                  : " · " + status(r.entries[0])}
              </small>
              <h2>{sessionTitle(r)}</h2>
              {r.closed && r.started && (staff || r.entries[0]?.finished) && (
                <small>
                  {r.reviewBlocked
                    ? "Pembahasan terkunci · Sesi lain masih terbuka"
                    : r.releasedAt
                      ? "Pembahasan dibuka"
                      : "Pembahasan terkunci"}
                </small>
              )}
              <p>{r.subject}</p>
              <p>
                {date(r.scheduled)} · {r.tutor}
              </p>
              <p>
                {r.total} soal · {clock(r.seconds)}
              </p>
              <Link className="on" to={base + "/" + r.id}>
                {r.closed
                  ? "Lihat hasil"
                  : staff
                    ? "Kelola sesi"
                    : r.entries.length
                      ? "Buka sesi"
                      : "Pilih ujian"}
                →
              </Link>
            </article>
          ))}
          {!list.length && (
            <p className="panel">
              {rooms.isLoading ? "Memuat…" : "Belum ada sesi di sini."}
            </p>
          )}
        </div>
      )}
    </>
  );
}

function Session({
  id,
  admin,
  staff,
  monitor,
  base,
}: {
  id: string;
  admin: boolean;
  staff: boolean;
  monitor: boolean;
  base: string;
}) {
  const { user } = useAuth();
  const nav = useNavigate();
  const url = endpoint + "/" + id;
  const query = useQuery({
    queryKey: ["tel", user?.id, id],
    queryFn: () => apiGet<Detail>(url),
    refetchInterval: 3000,
    refetchIntervalInBackground: true,
    retry: 1,
  });
  const [selected, select] = useState<string[]>([]);
  const [tick, time] = useState(Date.now);
  useEffect(() => {
    const i = setInterval(() => time(Date.now()), 500);
    return () => clearInterval(i);
  }, []);
  const action = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiPost<Room | true>(url, data),
    onSuccess: (result) => {
      if (result !== true) {
        nav(base + "/" + result.id);
        return;
      }
      select([]);
      void query.refetch();
    },
  });
  const act = (actionName: string, ids?: string[]) => {
    if (actionName === "approved") {
      const repeats = query.data?.entries.filter(
        (e) => ids?.includes(e.userId) && e.previousSessions?.length,
      );
      if (
        repeats?.length &&
        !confirm(
          "Pernah mengerjakan paket ini: " +
            repeats.map((e) => e.name).join(", ") +
            ". Tetap setujui?",
        )
      )
        return;
    }
    action.mutate({ action: actionName, ids });
  };
  const r = query.data;
  if (!r)
    return (
      <section className="panel">
        {query.error ? err(query.error) : "Memuat sesi…"}
      </section>
    );
  const now = r.now + Math.max(0, tick - query.dataUpdatedAt);
  const left = Math.max(
    0,
    Math.ceil((Date.parse(r.deadline ?? r.scheduled) - now) / 1000),
  );
  const open = !r.closed && (!r.started || left > 0);
  const me = r.mine;
  const pending = r.entries.filter((e) => e.status === "pending");
  const approved = r.entries.filter((e) => e.status === "approved");
  if (monitor) return <Board {...{ r, left, now }} />;
  const working = me?.started && !me.finished && open;
  return (
    <>
      <Link to={base}>← Tactical Exam Live</Link>
      <header className="hero">
        <small>
          {state(r, now)} · {r.total} SOAL
        </small>
        <h1>{sessionTitle(r)}</h1>
        <p>
          {r.subject} · {r.tutor}
        </p>
        <p>
          {date(r.scheduled)} · Durasi {clock(r.seconds)}
        </p>
        {r.started && !r.closed && <h2>Sisa waktu {clock(left)}</h2>}
      </header>
      {(query.error || action.error) && (
        <p role="alert">{err(query.error || action.error)}</p>
      )}
      {staff ? (
        <>
          <section className="panel">
            <h2>Kontrol ujian</h2>
            <nav>
              {!r.started && open && (
                <button
                  className="on"
                  disabled={action.isPending}
                  onClick={() =>
                    confirm("Mulai ujian untuk seluruh peserta sekarang?") &&
                    act("start")
                  }
                >
                  Mulai Ujian
                </button>
              )}
              <Link
                className="on"
                target="_blank"
                to={base.replace("exam-live", "exam-monitor") + "/" + id}
              >
                Monitor Live ↗
              </Link>
              {r.closed &&
                (r.nextRoom ? (
                  <Link className="on" to={base + "/" + r.nextRoom.id}>
                    Buka Sesi {r.nextRoom.sessionNumber}
                  </Link>
                ) : (
                  <button
                    className="on"
                    disabled={action.isPending}
                    onClick={() =>
                      confirm(
                        "Buat sesi baru dengan soal dan durasi yang sama? Pendaftaran langsung dibuka. Peserta perlu mendaftar kembali." +
                          (r.releasedAt
                            ? " Pembahasan yang sudah dibuka akan terkunci sementara selama sesi baru terbuka."
                            : ""),
                      ) && act("next")
                    }
                  >
                    Buat Sesi Berikutnya
                  </button>
                ))}
              {admin &&
                r.closed &&
                r.started &&
                !r.releasedAt &&
                r.ranking.length > 0 && (
                  <button
                    disabled={action.isPending || r.reviewBlocked}
                    onClick={() =>
                      confirm(
                        "Buka kunci jawaban dan pembahasan untuk peserta yang menyelesaikan sesi ini?",
                      ) && act("release")
                    }
                  >
                    Buka Pembahasan
                  </button>
                )}
              {!r.closed && (
                <button
                  className="danger"
                  disabled={action.isPending}
                  onClick={() =>
                    confirm(
                      "Tutup sesi sekarang? Jawaban aktif akan dikumpulkan. Pembahasan tetap terkunci sampai dibuka Admin.",
                    ) && act("close")
                  }
                >
                  Selesai Sesi
                </button>
              )}
            </nav>
            <p>
              {r.closed && (
                <strong className="block">
                  {r.reviewBlocked
                    ? "Kunci jawaban dan pembahasan terkunci sampai semua sesi paket ini ditutup."
                    : r.releasedAt
                      ? "Pembahasan sudah dibuka Admin."
                      : "Pembahasan terkunci. Hanya Admin yang dapat membukanya."}
                </strong>
              )}
              {approved.length} disetujui · {pending.length} menunggu ·{" "}
              {r.ranking.length} selesai
            </p>
          </section>
          {open && (
            <section className="panel">
              <h2>Verifikasi peserta ({pending.length})</h2>
              {pending.length > 0 && (
                <nav>
                  <button
                    onClick={() =>
                      select(
                        selected.length === pending.length
                          ? []
                          : pending.map((e) => e.userId),
                      )
                    }
                  >
                    {selected.length === pending.length
                      ? "Batal pilih"
                      : "Pilih Semua"}
                  </button>
                  <button
                    className="on"
                    disabled={!selected.length || action.isPending}
                    onClick={() => act("approved", selected)}
                  >
                    Setujui ({selected.length})
                  </button>
                  <button
                    className="danger"
                    disabled={!selected.length || action.isPending}
                    onClick={() => act("rejected", selected)}
                  >
                    Tolak
                  </button>
                </nav>
              )}
              {pending.map((e) => (
                <div className="row" key={e.userId}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.includes(e.userId)}
                      onChange={(v) =>
                        select(
                          v.target.checked
                            ? [...selected, e.userId]
                            : selected.filter((x) => x !== e.userId),
                        )
                      }
                    />{" "}
                    {e.name}
                    {!!e.previousSessions?.length && (
                      <span className="block rounded-lg bg-amber-100 p-2 text-sm text-amber-950">
                        Pernah mengerjakan paket ini · Sesi{" "}
                        {e.previousSessions.join(", ")}
                      </span>
                    )}
                  </label>
                  <nav>
                    <button
                      disabled={action.isPending}
                      onClick={() => act("approved", [e.userId])}
                    >
                      Setujui
                    </button>
                    <button
                      disabled={action.isPending}
                      onClick={() => act("rejected", [e.userId])}
                    >
                      Tolak
                    </button>
                  </nav>
                </div>
              ))}
            </section>
          )}
        </>
      ) : (
        !working && (
          <section className="panel">
            <h2>
              {me?.finished
                ? "Nilai Anda · " + me.score?.toFixed(2)
                : status(me ?? undefined)}
            </h2>
            {!me && open && (
              <button
                className="on"
                disabled={action.isPending}
                onClick={() => act("apply")}
              >
                Ajukan Ikut Ujian
              </button>
            )}
            {open && me?.status === "approved" && !r.started && (
              <p>
                Ruang tunggu · {approved.length} peserta disetujui. Tunggu tutor
                memulai ujian.
              </p>
            )}
            {me?.status === "approved" && r.started && open && !me.started && (
              <>
                <p>
                  Ujian sedang berlangsung hingga {date(r.deadline!)}. Tidak ada
                  tambahan waktu.
                </p>
                <button
                  className="on"
                  disabled={action.isPending}
                  onClick={() => act("begin")}
                >
                  Mulai Ujian · {clock(left)}
                </button>
              </>
            )}
            {me?.finished && !r.releasedAt && (
              <p>
                {r.reviewBlocked
                  ? "Kunci jawaban dan pembahasan terkunci karena sesi lain pada paket ini masih terbuka."
                  : "Jawaban terkunci. Pembahasan tersedia setelah Admin membukanya."}
              </p>
            )}
            {!open && !me?.finished && <p>Waktu pengerjaan telah berakhir.</p>}
            {me?.finished && r.releasedAt && (
              <p>
                {me.correct} benar · {me.answered - me.correct} salah ·{" "}
                {r.total - me.answered} kosong
              </p>
            )}
          </section>
        )
      )}
      {(working || (me?.finished && r.releasedAt)) && (
        <Exam
          key={String(!!r.closed)}
          url={url}
          review={!!r.releasedAt}
          left={left}
          refresh={() => void query.refetch()}
        />
      )}
      {!working && r.started && (staff || me?.status === "approved") && (
        <section className="panel">
          <h2>Ranking & Podium {open ? "sementara" : "akhir"}</h2>
          <Ranks r={r} />
          {staff && r.closed && r.ranking.length > 0 && <Exports r={r} />}
        </section>
      )}
      {staff && (
        <section className="panel">
          <h2>Daftar peserta</h2>
          {r.entries.map((e) => (
            <div key={e.userId} className="row">
              <strong>{e.name}</strong>
              <span>
                {status(e)} · {e.answered}/{r.total} soal
              </span>
              {e.started && (
                <span>
                  Mulai {date(e.started)}{" "}
                  {e.finished && " · Selesai " + date(e.finished)}
                </span>
              )}
              {r.closed && e.finished && (
                <span>
                  {e.correct} benar · {e.answered - e.correct} salah ·{" "}
                  {r.total - e.answered} kosong
                </span>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
function Token({ s }: { s: string }) {
  return isCermatIconKey(s) ? (
    <span className="inline-block size-10">
      <CermatIcon name={s} />
    </span>
  ) : (
    <span>{s}</span>
  );
}
function Exam({
  url,
  review,
  left,
  refresh,
}: {
  url: string;
  review: boolean;
  left: number;
  refresh: () => void;
}) {
  const [paper, set] = useState<Paper>(),
    [index, go] = useState(0),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    apiGet<Paper>(url + "/questions")
      .then((p) => {
        if (active) set(p);
      })
      .catch((e) => report(err(e)));
    return () => {
      active = false;
    };
  }, [url]);
  if (!paper) return <p role="status">{error || "Memuat soal…"}</p>;
  const q = paper.questions[index],
    picked = paper.answers[index] ?? [],
    count = Object.keys(paper.answers).length;
  async function save(j?: number) {
    if (!paper || lock.current || review) return;
    lock.current = true;
    wait(true);
    report("");
    try {
      if (j === undefined) {
        if (
          !confirm(
            "Kumpulkan " +
              count +
              " jawaban? " +
              (paper.questions.length - count) +
              " soal kosong. Sisa waktu " +
              clock(left) +
              ". Jawaban tidak dapat diubah lagi.",
          )
        )
          return;
        await apiPost(url, { action: "finish", version: paper.version });
        refresh();
      } else {
        const choices = picked.includes(j)
          ? picked.filter((x) => x !== j)
          : q.multipleCorrect
            ? [...picked, j]
            : [j];
        const { version } = await apiPost<{ version: number }>(url, {
          action: "save",
          index,
          choices,
          version: paper.version,
        });
        const answers = { ...paper.answers };
        if (choices.length) answers[index] = choices;
        else delete answers[index];
        set({ ...paper, answers, version });
        if (q.tokens && choices.length && index < paper.questions.length - 1)
          go(index + 1);
      }
    } catch (e) {
      report(err(e));
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return (
    <section className="panel">
      <div className="row timer">
        <strong>
          {review ? "Pembahasan" : "Soal"} {index + 1}/{paper.questions.length}
        </strong>
        <span>
          {busy ? "Menyimpan…" : count + " dijawab"} {!review && clock(left)}
        </span>
      </div>
      <h2 className="whitespace-pre-wrap">{q.prompt}</h2>
      {q.imageUrl && <img src={q.imageUrl} alt="Soal" />}
      {q.tokens && (
        <nav>
          {q.tokens.map((s) => (
            <Token key={s} s={s} />
          ))}
        </nav>
      )}
      {q.multipleCorrect && <p>Pilih semua jawaban yang benar.</p>}
      <div className={q.tokens ? "symbols" : "options"}>
        {q.options.map((o, j) => (
          <button
            key={j}
            aria-pressed={picked.includes(j)}
            className={picked.includes(j) ? "on" : ""}
            disabled={review || busy}
            onClick={() => save(j)}
          >
            <Token s={o.label} />
            {o.imageUrl && <img src={o.imageUrl} alt="Pilihan" />}
            {review && o.isCorrect && <b> ✓ Kunci</b>}
          </button>
        ))}
      </div>
      {review && (
        <div className="row">
          <p>{q.explanation || "Lihat pilihan bertanda kunci."}</p>
          {q.explanationImageUrl && (
            <img src={q.explanationImageUrl} alt="Pembahasan" />
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <nav>
        <button disabled={!index || busy} onClick={() => go(index - 1)}>
          ← Sebelumnya
        </button>
        <button
          disabled={busy || index === paper.questions.length - 1}
          onClick={() => go(index + 1)}
        >
          Berikutnya →
        </button>
        {!review && (
          <button disabled={busy} className="on" onClick={() => save()}>
            Selesai Ujian
          </button>
        )}
      </nav>
      <details>
        <summary>Semua nomor soal</summary>
        <nav>
          {paper.questions.map((_, i) => (
            <button
              disabled={busy}
              className={paper.answers[i] ? "on" : ""}
              key={i}
              onClick={() => go(i)}
            >
              {i + 1}
            </button>
          ))}
        </nav>
      </details>
    </section>
  );
}
function Exports({ r }: { r: Detail }) {
  const name = "Tactical-Exam-" + r.id;
  const rows = r.ranking.map((p, i) => [
    String(i + 1),
    p.name,
    p.score.toFixed(2),
  ]);
  const header = ["Peringkat", "Nama peserta", "Nilai"];
  async function download(kind: string) {
    try {
      if (kind === "Excel") {
        const { default: write } = await import("write-excel-file");
        await write(
          [
            [sessionTitle(r), r.subject, date(r.scheduled)],
            header,
            ...rows,
          ].map((row) => row.map((value) => ({ type: String, value }))),
          {
            fileName: name + ".xlsx",
            columns: [{ width: 25 }, { width: 50 }, { width: 28 }],
          },
        );
      } else if (kind === "PDF") {
        const [{ jsPDF }, { default: autoTable }] = await Promise.all([
          import("jspdf"),
          import("jspdf-autotable"),
        ]);
        const doc = new jsPDF();
        doc.setFontSize(16);
        doc.text(sessionTitle(r), 14, 17, { maxWidth: 180 });
        doc.setFontSize(10);
        doc.text(date(r.scheduled), 14, 40);
        autoTable(doc, { head: [header], body: rows, startY: 45 });
        doc.save(name + ".pdf");
      } else {
        const c = document.createElement("canvas");
        c.width = 1600;
        c.height = 900;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#0c1d3e";
        ctx.fillRect(0, 0, 1600, 900);
        ctx.textAlign = "center";
        ctx.fillStyle = "#77eaff";
        ctx.font = "bold 32px Arial";
        ctx.fillText("TACTICAL EXAM LIVE", 800, 96);
        ctx.font = "bold 60px Arial";
        ctx.fillStyle = "white";
        ctx.fillText(sessionTitle(r), 800, 200, 1480);
        ctx.font = "32px Arial";
        ctx.fillText(date(r.scheduled), 800, 270);
        rows.slice(0, 3).forEach(([rank, n, s], i) => {
          const x = [800, 290, 1310][i],
            y = [360, 440, 500][i];
          ctx.fillStyle = ["#ffcf57", "#d2e4fb", "#ffc495"][i];
          ctx.fillRect(x - 235, y, 470, 900 - y);
          ctx.fillStyle = "#11274a";
          ctx.font = "bold 80px Arial";
          ctx.fillText("#" + rank, x, y + 105);
          ctx.font = "bold 42px Arial";
          ctx.fillText(n, x, y + 200, 430);
          ctx.font = "bold 65px Arial";
          ctx.fillText(s, x, y + 310);
        });
        const a = document.createElement("a");
        a.href = c.toDataURL();
        a.download = name + ".png";
        a.click();
      }
    } catch (e) {
      alert(err(e));
    }
  }
  return (
    <nav>
      {["Excel", "PDF", "Podium PNG"].map((k) => (
        <button key={k} onClick={() => download(k)}>
          Unduh {k}
        </button>
      ))}
    </nav>
  );
}
function Ranks({ r, page }: { r: Detail; page?: number }) {
  const offset =
    page === undefined
      ? 0
      : (page % Math.max(1, Math.ceil(r.ranking.length / 5))) * 5;
  return r.ranking.length ? (
    <>
      <div className="podium">
        {[1, 0, 2].map((i) => {
          const p = r.ranking[i];
          return (
            <div key={i + "-" + p?.name}>
              <small>#{i + 1}</small>
              <strong>{p?.name ?? "—"}</strong>
              <b>{p?.score.toFixed(2)}</b>
            </div>
          );
        })}
      </div>
      {r.ranking
        .slice(offset, page === undefined ? undefined : offset + 5)
        .map((p, i) => (
          <div className="row" key={i}>
            <strong>
              #{offset + i + 1} {p.name} {p.me ? "(Anda)" : ""}
            </strong>
            <b>{p.score.toFixed(2)}</b>
          </div>
        ))}
    </>
  ) : (
    <p>Menunggu peserta pertama menyelesaikan ujian.</p>
  );
}
function Board({ r, left, now }: { r: Detail; left: number; now: number }) {
  const approved = r.entries.filter((e) => e.status === "approved");
  const waiting = approved.filter((e) => !e.started).length;
  const done = r.ranking.length;
  const end = r.closed || (r.started && !left);
  const page = Math.floor(now / 10000);
  const offset = (page % Math.max(1, Math.ceil(approved.length / 12))) * 12;
  return (
    <>
      <div className="top">
        <img src="/Logo_tactical.png" alt="Tactical Education" />
        <strong>TACTICAL EXAM LIVE</strong>
        <span>
          {new Date(now).toLocaleTimeString("id-ID", {
            timeZone: "Asia/Makassar",
          })}{" "}
          WITA
        </span>
        <button
          aria-label="Layar penuh"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen?.()
          }
        >
          ⛶
        </button>
      </div>
      <div className="row">
        <div>
          <small>
            {end
              ? "HASIL AKHIR"
              : r.started
                ? "● LIVE  /  PERINGKAT SEMENTARA"
                : "RUANG TUNGGU"}
          </small>
          <h1>{sessionTitle(r)}</h1>
          <p>{r.subject}</p>
        </div>
        {!end && (
          <div>
            <small>{r.started ? "SISA WAKTU" : "MENUJU JADWAL"}</small>
            <h1
              style={{ color: r.started && left < 60 ? "#ff9387" : "#68e7ff" }}
            >
              {clock(left)}
            </h1>
          </div>
        )}
      </div>
      <div className="counts">
        <span>{approved.length} disetujui</span>
        {!r.started ? (
          <>
            <span>{r.entries.length} pendaftar</span>
            <span>
              {r.entries.filter((e) => e.status === "pending").length} menunggu
              verifikasi
            </span>
          </>
        ) : (
          <>
            <span>{approved.length - waiting - done} mengerjakan</span>
            <span>{waiting} belum mulai</span>
            <span>{done} selesai</span>
            {end && done > 0 && (
              <span>Tertinggi {r.ranking[0].score.toFixed(2)}</span>
            )}
            {end && done > 0 && (
              <span>
                Rata-rata{" "}
                {(r.ranking.reduce((a, b) => a + b.score, 0) / done).toFixed(2)}
              </span>
            )}
          </>
        )}
      </div>
      {r.started ? (
        <Ranks r={r} page={page} />
      ) : (
        <div className="people">
          {approved.slice(offset, offset + 12).map((e) => (
            <strong key={e.userId}>{e.name}</strong>
          ))}
          {!approved.length && <p>Menunggu peserta yang disetujui</p>}
        </div>
      )}
    </>
  );
}
