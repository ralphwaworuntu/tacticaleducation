import { slotName, statuses, timeWita, type Meeting } from "./shared";
export type Filters = {
  start: string;
  end: string;
  subject: string;
  teacher: string;
  student: string;
};
export function totals(rows: Meeting[]) {
  const present = rows.flatMap((m) =>
    m.entries.filter((e) => e.status === "Hadir"),
  );
  return {
    unique: new Set(present.map((e) => e.studentId)).size,
    count: present.length,
  };
}
export function sessionCounts(m: Meeting, teacher = "") {
  return (m.combined ? [0] : [1, 2])
    .map((n) => {
      const saved = m.sessions.find((s) => s.slot === n);
      if (teacher && saved?.teacherId !== teacher)
        return slotName(n) + ": di luar filter";
      return (
        slotName(n) +
        ": " +
        (saved
          ? m.entries.filter((e) => e.slot === n && e.status === "Hadir")
              .length + " hadir"
          : "belum disimpan")
      );
    })
    .join(" · ");
}
export function statusCounts(m: Meeting) {
  return statuses
    .map((s) => s + " " + m.entries.filter((e) => e.status === s).length)
    .join(" · ");
}
export async function downloadReport(
  data: Meeting[],
  filters: Filters,
  filterLabel: string,
) {
  const [{ jsPDF }, { default: table }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const pdf = new jsPDF();
  const ink: [number, number, number] = [24, 49, 91];
  const logo = new Image();
  logo.src = "/Logo_tactical.png";
  await logo.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 120;
  canvas.height = Math.round((120 * logo.height) / logo.width);
  canvas.getContext("2d")!.drawImage(logo, 0, 0, canvas.width, canvas.height);
  pdf.addImage(
    canvas.toDataURL(),
    "PNG",
    14,
    11,
    16,
    (16 * logo.height) / logo.width,
  );
  pdf.setFontSize(16);
  pdf.text("Tactical Education", 34, 17);
  pdf.setFontSize(12);
  pdf.text("Rekap dan daftar hadir siswa", 34, 24);
  pdf.setFontSize(10);
  const meta = pdf.splitTextToSize(
    [
      filters.start + " s.d. " + filters.end + " WITA",
      filterLabel,
      "Diunduh " + timeWita(new Date().toISOString()),
    ].join("\n"),
    180,
  );
  pdf.text(meta, 14, 36);
  const y = 42 + meta.length * 4.3;
  const total = totals(data);
  pdf.text(
    total.unique +
      " siswa unik hadir  |  " +
      total.count +
      " kehadiran pelajaran",
    14,
    y,
  );
  const options = {
    styles: { fontSize: 9 },
    headStyles: { fillColor: ink },
    margin: { bottom: 17 },
  };
  table(pdf, {
    ...options,
    startY: y + 5,
    head: [["Tanggal", "Pelajaran", "Pencatatan sesi", "Status siswa"]],
    body: data.map((m) => [
      m.date,
      m.subjectName,
      sessionCounts(m, filters.teacher),
      statusCounts(m),
    ]),
  });
  for (const m of data) {
    pdf.addPage();
    pdf.setFontSize(13);
    pdf.text(m.subjectName + " · " + m.date, 14, 18, { maxWidth: 180 });
    const teachers = m.sessions.map(
      (s) =>
        slotName(s.slot) +
        " — " +
        s.teacherName +
        "; disimpan " +
        s.actorName +
        " " +
        timeWita(s.savedAt),
    );
    const lines = pdf.splitTextToSize(
      [sessionCounts(m, filters.teacher), ...teachers].join("\n"),
      180,
    );
    pdf.setFontSize(9);
    pdf.text(lines, 14, 34);
    table(pdf, {
      ...options,
      startY: 38 + lines.length * 4,
      head: [["Nama siswa", "Kehadiran", "Sesi", "Keterangan"]],
      body: m.entries.map((e) => [
        e.name,
        e.status,
        e.slot === null ? "—" : slotName(e.slot),
        e.note,
      ]),
    });
  }
  for (let i = 1; i <= pdf.getNumberOfPages(); i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.text(
      "Tactical Education · " + i + " / " + pdf.getNumberOfPages(),
      14,
      290,
    );
  }
  pdf.save("Absensi_" + filters.start + "_" + filters.end + ".pdf");
}
export async function downloadSpreadsheet(
  data: Meeting[],
  filters: Filters,
  caption: string,
) {
  const { default: write } = await import("write-excel-file");
  const cells = (values: string[]) =>
    values.map((value) => ({ value, type: String }));
  const total = totals(data);
  const summary = [
    cells(["Tactical Education", filters.start, filters.end, "WITA", caption]),
    cells([
      "Siswa unik hadir",
      String(total.unique),
      "Kehadiran pelajaran",
      String(total.count),
    ]),
    cells(["Tanggal", "Pelajaran", "Pencatatan sesi", "Status siswa"]),
    ...data.map((m) =>
      cells([
        m.date,
        m.subjectName,
        sessionCounts(m, filters.teacher),
        statusCounts(m),
      ]),
    ),
  ];
  const details = [
    cells([
      "Tanggal",
      "Pelajaran",
      "Nama siswa",
      "Status",
      "Sesi",
      "Pengajar",
      "Keterangan",
    ]),
    ...data.flatMap((m) =>
      m.entries.map((e) =>
        cells([
          m.date,
          m.subjectName,
          e.name,
          e.status,
          e.slot === null ? "" : slotName(e.slot),
          m.sessions.find((s) => s.slot === e.slot)?.teacherName ?? "",
          e.note,
        ]),
      ),
    ),
  ];
  await write([summary, details], {
    sheets: ["Ringkasan", "Detail Siswa"],
    fileName: "Absensi_" + filters.start + "_" + filters.end + ".xlsx",
  });
}
