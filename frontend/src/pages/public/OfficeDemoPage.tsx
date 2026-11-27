import { useState } from 'react';

type Staff = readonly [code: string, name: string, duty: string];
type Floor = { level: number; name: string; staff: Staff[] };

const floors: Floor[] = [
  { level: 5, name: 'Executive Center', staff: [
    ['TAI-01', 'AI Manager', 'Menyusun prioritas dan membagi tugas sesuai biaya, kapasitas dan ketergantungan pekerjaan.'],
    ['TAI-12', 'AI Quality Control', 'Memeriksa akurasi, format dan hak akses, lalu mencatat temuan untuk ditindaklanjuti.'],
    ['TAI-13', 'AI Operational Analyst', 'Menilai kinerja, mutu, biaya dan kepatuhan secara independen untuk Direktur.'],
  ] },
  { level: 4, name: 'Academic Center', staff: [
    ['TAI-05', 'AI Pengembangan Materi', 'Menyiapkan modul, rangkuman dan presentasi untuk kegiatan pembelajaran.'],
    ['TAI-06', 'AI Bank Soal & Standardisasi Dokumen', 'Memeriksa soal, pilihan jawaban, kunci, pembahasan dan duplikasi dalam paket ujian.'],
    ['TAI-07', 'AI Evaluasi Siswa', 'Menyusun evaluasi dan rekomendasi pembinaan dari hasil latihan dan kehadiran.'],
  ] },
  { level: 3, name: 'TACTICAL AI CREATIVE STUDIO', staff: [
    ['TAI-09', 'AI Creative Designer & Video Editor', 'Menyusun desain, storyboard dan hasil suntingan video.'],
    ['TAI-10', 'AI Marketing', 'Menyiapkan kalender konten, naskah publikasi dan evaluasi statistik.'],
  ] },
  { level: 2, name: 'Finance & Technology Center', staff: [
    ['TAI-08', 'AI Finance', 'Mengolah rekap transaksi dan menyusun proyeksi serta draf laporan keuangan.'],
    ['TAI-11', 'AI Developer', 'Memantau sistem, menganalisis insiden dan menyusun usulan perbaikan teknis.'],
  ] },
  { level: 1, name: 'Administration & Operational Center', staff: [
    ['TAI-02', 'AI Sekretaris', 'Menyiapkan agenda dan memeriksa benturan jadwal tutor, waktu dan tempat.'],
    ['TAI-03', 'AI Administrasi', 'Menyiapkan daftar hadir dan rekap administrasi siswa.'],
    ['TAI-04', 'AI Pelaporan & Hubungan Orang Tua', 'Menyusun laporan harian dan draf pesan kepada wali.'],
  ] },
];

export function OfficeDemoPage() {
  const [floor, setFloor] = useState(floors[0]);
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900">
      <header className="bg-slate-950 px-6 py-8 text-white sm:px-10">
        <p className="text-sm font-semibold text-amber-300">Demo lokal · Direktori 2D</p>
        <h1 className="mt-2 text-3xl font-bold">Virtual AI Office</h1>
        <p className="mt-3 max-w-xl text-slate-200">Jelajahi lima lantai dan bidang kerja 13 personel AI. Direktori ini menggunakan data contoh statis.</p>
      </header>
      <div className="grid sm:grid-cols-[minmax(14rem,2fr)_3fr]">
        <nav aria-label="Pilih lantai kantor" className="space-y-2 border-b border-slate-200 bg-slate-50 p-5 sm:border-b-0 sm:border-r">
          {floors.map(item => (
            <button type="button" key={item.level} aria-pressed={item === floor} onClick={() => setFloor(item)}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-300 bg-white p-3 text-left text-sm hover:border-slate-500 aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white">
              <span className="shrink-0 font-bold">Lantai {item.level}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>
        <section aria-label="Personel lantai" className="p-6 sm:p-8">
          <p aria-live="polite" className="text-sm text-slate-600">Lantai {floor.level} · {floor.staff.length} personel AI</p>
          <h2 className="mt-1 text-2xl font-bold">{floor.name}</h2>
          {floor.level === 5 && <p className="mt-2 text-sm text-slate-600">Kantor Direktur berada di lantai ini.</p>}
          <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
            {floor.staff.map(([code, name, duty]) => (
              <details key={code} className="py-3">
                <summary className="cursor-pointer rounded py-1 font-semibold">
                  <span className="mr-2 text-xs font-medium text-slate-600">{code}</span>{name}
                </summary>
                <p className="py-2 text-sm leading-relaxed text-slate-700">{duty}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
