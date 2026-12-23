import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { toast } from "sonner";
import {
  root,
  useCatalog,
  useTask,
  type Meeting,
  type Person,
} from "./shared";
import { Shell } from "./Shell";

export function DirectoryPage({ kind }: { kind: "subjects" | "teachers" }) {
  const catalog = useCatalog();
  const subjects = kind === "subjects";
  const items = subjects ? catalog.data?.subjects : catalog.data?.teachers;
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [combined, setCombined] = useState(false);
  const { busy, run } = useTask();
  function clear() {
    setId("");
    setName("");
    setCombined(false);
  }
  return (
    <Shell title={subjects ? "Mata Pelajaran" : "Data Mentor Absensi"}>
      <div className="att-panel">
        <form
          className="att-tools"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const data = {
                name: name.trim(),
                combined,
                active: items?.find((i) => i.id === id)?.active ?? true,
              };
              if (id) await apiPut(root + "/" + kind + "/" + id, data);
              else await apiPost(root + "/" + kind, data);
              clear();
              await catalog.refetch();
              toast.success("Data tersimpan");
            });
          }}
        >
          <label>
            {subjects ? "Nama pelajaran" : "Nama pengajar"}
            <input
              required
              maxLength={190}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {subjects && (
            <label>
              Pola absensi
              <select
                value={combined ? "gabung" : "dua"}
                onChange={(e) => setCombined(e.target.value === "gabung")}
              >
                <option value="dua">Sesi 1 atau Sesi 2</option>
                <option value="gabung">Sesi gabungan</option>
              </select>
            </label>
          )}
          <Button disabled={busy || !name.trim()}>
            {id
              ? "Simpan perubahan"
              : subjects
                ? "Tambah pelajaran"
                : "Tambah mentor"}
          </Button>
          {id && (
            <Button type="button" variant="outline" onClick={clear}>
              Batal
            </Button>
          )}
        </form>
      </div>
      <div className="att-panel">
        {catalog.isError && <p role="alert">Data gagal dimuat.</p>}
        {items?.length === 0 && <p>Belum ada nama pengajar.</p>}
        {items?.map((item) => (
          <div className="att-row" key={item.id}>
            <div>
              <strong>{item.name}</strong>
              <small>
                {subjects &&
                  (catalog.data?.subjects.find((s) => s.id === item.id)
                    ?.combined
                    ? "Sesi gabungan · "
                    : "Dua sesi · ")}
                {item.active ? "Aktif" : "Nonaktif"}
              </small>
            </div>
            <div className="att-tools">
              <Button
                variant="outline"
                onClick={(event) => {
                  event.currentTarget.closest("main")?.scrollTo({ top: 0 });
                  setId(item.id);
                  setName(item.name);
                  setCombined(
                    catalog.data?.subjects.find((s) => s.id === item.id)
                      ?.combined ?? false,
                  );
                }}
              >
                Edit
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      (item.active ? "Nonaktifkan " : "Aktifkan ") +
                        item.name +
                        "?",
                    )
                  )
                    void run(async () => {
                      await apiPut(root + "/" + kind + "/" + item.id, {
                        ...item,
                        active: !item.active,
                      });
                      clear();
                      await catalog.refetch();
                    });
                }}
              >
                {item.active ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

type Preview = { name: string; duplicate: boolean; distinct: boolean };
const normalize = (s: string) =>
  s.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
export function AttendanceStudentsPage() {
  const query = useQuery({
    queryKey: ["attendance-students"],
    queryFn: () =>
      apiGet<{ students: Person[]; meetings: Meeting[] }>(root + "/students"),
  });
  const [name, setName] = useState(""),
    [id, setId] = useState(""),
    [meetingId, setMeeting] = useState("");
  const [distinct, setDistinct] = useState(false),
    [preview, setPreview] = useState<Preview[]>([]),
    [blank, setBlank] = useState(0),
    [search, setSearch] = useState("");
  const { busy, run } = useTask();
  const students = query.data?.students ?? [];
  const known = new Set(students.map((s) => normalize(s.name)));
  async function add(rows: { name: string; distinct: boolean }[]) {
    const r = await apiPost<{ added: number; skipped: number }>(
      root + "/students",
      { rows, ...(meetingId ? { meetingId } : {}) },
    );
    toast.success(r.added + " nama ditambahkan, " + r.skipped + " dilewati");
    await query.refetch();
  }
  async function parse(file: File) {
    setPreview([]);
    setBlank(0);
    const { default: read } = await import("read-excel-file");
    const rows = await read(file);
    const header = rows.findIndex((row) =>
      row.some((cell) => normalize(String(cell ?? "")) === "nama siswa"),
    );
    if (header < 0)
      throw new Error("Kolom NAMA SISWA tidak ditemukan pada lembar pertama.");
    const col = rows[header].findIndex(
      (cell) => normalize(String(cell ?? "")) === "nama siswa",
    );
    const seen = new Set(known);
    const values: Preview[] = [];
    let empty = 0;
    for (const row of rows.slice(header + 1)) {
      const name = String(row[col] ?? "").trim();
      if (!name) {
        empty++;
        continue;
      }
      if (name.length > 190) throw new Error("Nama melebihi 190 karakter.");
      values.push({
        name,
        duplicate: seen.has(normalize(name)),
        distinct: false,
      });
      seen.add(normalize(name));
    }
    setPreview(values);
    setBlank(empty);
    if (!values.length) toast.info("Tidak ada nama dalam lembar ini.");
  }
  return (
    <Shell title="Data Siswa Absensi">
      <div className="att-panel">
        <h2>{id ? "Koreksi nama siswa" : "Tambah siswa"}</h2>
        <form
          className="att-tools"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              if (id) {
                await apiPut(root + "/students/" + id, { name });
                await query.refetch();
                toast.success("Nama diperbarui");
              } else await add([{ name, distinct }]);
              setId("");
              setName("");
              setDistinct(false);
            });
          }}
        >
          <label>
            Nama lengkap
            <input
              required
              value={name}
              maxLength={190}
              onChange={(e) => {
                setName(e.target.value);
                setDistinct(false);
              }}
            />
          </label>
          {!id && known.has(normalize(name)) && (
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={distinct}
                  onChange={(e) => setDistinct(e.target.checked)}
                />{" "}
                Tambahkan sebagai siswa berbeda
              </span>
            </label>
          )}
          <Button
            disabled={
              busy ||
              !name.trim() ||
              (!id && known.has(normalize(name)) && !distinct)
            }
          >
            {id ? "Simpan nama" : "Tambah siswa"}
          </Button>
          {id && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setId("");
                setName("");
              }}
            >
              Batal
            </Button>
          )}
        </form>
        <label>
          Tambahkan siswa baru ke pertemuan{" "}
          <select
            value={meetingId}
            onChange={(e) => setMeeting(e.target.value)}
          >
            <option value="">Hanya untuk pertemuan baru</option>
            {query.data?.meetings.map((m) => (
              <option key={m.id} value={m.id}>
                {m.date} · {m.subjectName}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="att-panel">
        <h2>Impor Excel</h2>
        <label className="att-tools">
          File .xlsx dengan kolom NAMA SISWA
          <input
            type="file"
            accept=".xlsx"
            disabled={busy || !query.data}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void run(() => parse(file));
            }}
          />
        </label>
        {preview.length > 0 && (
          <>
            <p>
              {preview.filter((r) => !r.duplicate).length} nama baru ·{" "}
              {preview.filter((r) => r.duplicate).length} nama sama · {blank}{" "}
              baris kosong
            </p>
            <div className="max-h-72 overflow-auto">
              {preview.map((r, i) => (
                <div className="att-row" key={i}>
                  <span>{r.name}</span>
                  {r.duplicate ? (
                    <label>
                      <input
                        type="checkbox"
                        checked={r.distinct}
                        onChange={(e) =>
                          setPreview((rows) =>
                            rows.map((v, j) =>
                              i === j
                                ? { ...v, distinct: e.target.checked }
                                : v,
                            ),
                          )
                        }
                      />{" "}
                      Siswa berbeda
                    </label>
                  ) : (
                    <small>Baru</small>
                  )}
                </div>
              ))}
            </div>
            <Button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await add(preview);
                  setPreview([]);
                })
              }
            >
              Simpan impor
            </Button>
          </>
        )}
      </div>
      <div className="att-panel">
        <label className="att-tools">
          Cari siswa
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        {query.isError && <p role="alert">Daftar gagal dimuat.</p>}
        {!students.length && !query.isLoading && <p>Daftar siswa kosong.</p>}
        {students
          .filter((s) => normalize(s.name).includes(normalize(search)))
          .map((s) => (
            <div className="att-row" key={s.id}>
              <span>{s.name}</span>
              <div className="att-tools">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(event) => {
                    setId(s.id);
                    setName(s.name);
                    event.currentTarget.closest("main")?.scrollTo({ top: 0 });
                  }}
                >
                  Edit nama
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => {
                    if (
                      !window.confirm(
                        "Hapus " +
                          s.name +
                          " dari daftar siswa? Riwayat dan daftar pertemuan yang sudah dibuka tetap tersimpan.",
                      )
                    )
                      return;
                    void run(async () => {
                      await apiDelete(root + "/students/" + s.id);
                      if (id === s.id) {
                        setId("");
                        setName("");
                      }
                      await query.refetch();
                      toast.success("Nama dihapus dari daftar siswa");
                    });
                  }}
                >
                  Hapus
                </Button>
              </div>
            </div>
          ))}
      </div>
    </Shell>
  );
}
