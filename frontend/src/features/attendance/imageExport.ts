import type { Filters } from "./report";
import type { Entry, Meeting } from "./shared";

/**
 * Gambar dihasilkan pada bidang kerja 1920 px lalu diperbesar (scale) agar
 * hasil PNG sangat tajam. Skala dibatasi agar tetap aman untuk semua browser.
 */
const BASE_WIDTH = 1920;
const MAX_SCALE = 3;
const PIXEL_BUDGET = 16_000_000;

const COLORS = {
  page: "#ffffff",
  navy: "#0b2c6f",
  navyDark: "#08215a",
  gold: "#f2b100",
  goldDeep: "#c98f00",
  green: "#1f9d3f",
  red: "#d92b2b",
  izin: "#b45309",
  sakit: "#7c3aed",
  slate: "#334155",
  ink: "#101828",
  muted: "#475569",
  rowAlt: "#eef1f6",
  line: "#c7d0dd",
};

type CanvasDocument = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  scale: number;
};

function createDocument(width: number, height: number): CanvasDocument {
  const scale = Math.min(
    MAX_SCALE,
    Math.sqrt(PIXEL_BUDGET / (width * height)),
    8192 / Math.max(width, height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas gambar tidak tersedia di browser ini.");
  context.scale(scale, scale);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  return { canvas, context, scale };
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function fitText(
  context: CanvasRenderingContext2D,
  value: string,
  maxWidth: number,
) {
  if (context.measureText(value).width <= maxWidth) return value;
  let text = value;
  while (text.length > 1 && context.measureText(text + "…").width > maxWidth) {
    text = text.slice(0, -1);
  }
  return text + "…";
}

function fillFittedText(
  context: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  context.fillText(fitText(context, value, maxWidth), x, y);
}

async function loadLogo() {
  const logo = new Image();
  logo.src = "/Logo_tactical.png";
  await logo.decode();
  return logo;
}

function safeFilename(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "_")
    .slice(0, 60);
}

function savePng(canvas: HTMLCanvasElement, filename: string) {
  return new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Gambar PNG gagal dibuat."));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      resolve();
    }, "image/png");
  });
}

function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("id-ID", {
    ...options,
    timeZone: "Asia/Makassar",
  }).format(new Date(date + "T00:00:00+08:00"));
}

type EntryKind = "present" | "izin" | "sakit" | "absent" | "pending";

function entryKind(entry: Entry): EntryKind {
  switch (entry.status) {
    case "Hadir":
      return "present";
    case "Izin":
      return "izin";
    case "Sakit":
      return "sakit";
    case "Belum diabsen":
      return "pending";
    default:
      return "absent";
  }
}

/* -------------------------------------------------------------------------- */
/* Ikon                                                                        */
/* -------------------------------------------------------------------------- */

function drawPerson(
  context: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  size: number,
  color: string,
) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(cx, baseY - 0.30 * size, 0.155 * size, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.moveTo(cx - 0.27 * size, baseY + 0.16 * size);
  context.quadraticCurveTo(cx, baseY - 0.26 * size, cx + 0.27 * size, baseY + 0.16 * size);
  context.closePath();
  context.fill();
}

function drawPeopleIcon(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  drawPerson(context, x + 0.66 * size, y + 0.74 * size, size * 0.86, color);
  drawPerson(context, x + 0.36 * size, y + 0.74 * size, size, color);
}

type BadgeSymbol = "check" | "cross" | "plus" | "letter";

function drawBadge(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  symbol: BadgeSymbol,
  letter = "i",
) {
  context.beginPath();
  context.arc(cx, cy, radius, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = "#ffffff";
  context.lineWidth = Math.max(2, radius * 0.24);
  context.lineCap = "round";
  context.lineJoin = "round";
  if (symbol === "check") {
    context.beginPath();
    context.moveTo(cx - radius * 0.44, cy + radius * 0.02);
    context.lineTo(cx - radius * 0.12, cy + radius * 0.36);
    context.lineTo(cx + radius * 0.46, cy - radius * 0.36);
    context.stroke();
  } else if (symbol === "cross") {
    const d = radius * 0.44;
    context.beginPath();
    context.moveTo(cx - d, cy - d);
    context.lineTo(cx + d, cy + d);
    context.moveTo(cx + d, cy - d);
    context.lineTo(cx - d, cy + d);
    context.stroke();
  } else if (symbol === "plus") {
    const d = radius * 0.5;
    context.beginPath();
    context.moveTo(cx - d, cy);
    context.lineTo(cx + d, cy);
    context.moveTo(cx, cy - d);
    context.lineTo(cx, cy + d);
    context.stroke();
  } else {
    context.fillStyle = "#ffffff";
    context.font = `900 ${Math.round(radius * 1.5)}px Arial, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(letter, cx, cy + radius * 0.08);
    context.textBaseline = "alphabetic";
  }
}

function drawHourglassIcon(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  context.fillStyle = color;
  const left = x + 0.18 * size;
  const right = x + 0.82 * size;
  const midX = x + 0.5 * size;
  context.fillRect(left - 0.06 * size, y + 0.06 * size, right - left + 0.12 * size, 0.09 * size);
  context.fillRect(left - 0.06 * size, y + 0.85 * size, right - left + 0.12 * size, 0.09 * size);
  context.beginPath();
  context.moveTo(left, y + 0.17 * size);
  context.lineTo(right, y + 0.17 * size);
  context.lineTo(midX, y + 0.5 * size);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(left, y + 0.83 * size);
  context.lineTo(right, y + 0.83 * size);
  context.lineTo(midX, y + 0.5 * size);
  context.closePath();
  context.fill();
}

/* -------------------------------------------------------------------------- */
/* Absensi harian                                                              */
/* -------------------------------------------------------------------------- */

function slotLabel(meeting: Meeting) {
  if (meeting.combined) return "Sesi Gabungan";
  const labels = meeting.sessions
    .map((session) => (session.slot === 0 ? "Sesi Gabungan" : "Sesi " + session.slot))
    .sort();
  return labels.length ? labels.join(" / ") : "";
}

function drawHeaderAccents(
  context: CanvasRenderingContext2D,
  width: number,
  bandHeight: number,
) {
  // Garis diagonal halus di latar
  context.save();
  context.globalAlpha = 0.55;
  context.strokeStyle = "#e9edf3";
  context.lineWidth = 12;
  for (let x = -bandHeight; x < width + bandHeight; x += 46) {
    context.beginPath();
    context.moveTo(x, bandHeight + 20);
    context.lineTo(x + bandHeight + 20, -20);
    context.stroke();
  }
  context.restore();

  const wedge = (
    x: number,
    y: number,
    sizeW: number,
    sizeH: number,
    dirX: 1 | -1,
    dirY: 1 | -1,
  ) => {
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + dirX * sizeW, y);
    context.lineTo(x, y + dirY * sizeH);
    context.closePath();
    context.fill();
  };

  const goldW = 470;
  const goldH = 210;
  const navyW = 350;
  const navyH = 152;

  // Emas (belakang), lalu navy (depan) di setiap sudut
  context.fillStyle = COLORS.gold;
  wedge(0, 0, goldW, goldH, 1, 1);
  wedge(width, 0, goldW, goldH, -1, 1);
  wedge(0, bandHeight, goldW, goldH, 1, -1);
  wedge(width, bandHeight, goldW, goldH, -1, -1);

  context.fillStyle = COLORS.navy;
  wedge(0, 0, navyW, navyH, 1, 1);
  wedge(width, 0, navyW, navyH, -1, 1);
  wedge(0, bandHeight, navyW, navyH, 1, -1);
  wedge(width, bandHeight, navyW, navyH, -1, -1);
}

function drawMetricCard(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  value: number,
  kind: "students" | "present" | "izin" | "sakit" | "absent" | "pending",
  labelFont = 21,
) {
  roundedRect(context, x, y, width, height, 16);
  context.fillStyle = "#ffffff";
  context.fill();
  context.strokeStyle = COLORS.gold;
  context.lineWidth = 3;
  context.stroke();

  const iconSize = 48;
  const iconX = x + 16;
  const iconY = y + (height - iconSize) / 2;
  const iconCx = iconX + iconSize / 2;
  const iconCy = iconY + iconSize / 2;
  if (kind === "students") {
    drawPeopleIcon(context, iconX, iconY, iconSize, COLORS.navy);
  } else if (kind === "present") {
    drawBadge(context, iconCx, iconCy, iconSize / 2, COLORS.green, "check");
  } else if (kind === "izin") {
    drawBadge(context, iconCx, iconCy, iconSize / 2, COLORS.izin, "letter");
  } else if (kind === "sakit") {
    drawBadge(context, iconCx, iconCy, iconSize / 2, COLORS.sakit, "plus");
  } else if (kind === "absent") {
    drawBadge(context, iconCx, iconCy, iconSize / 2, COLORS.red, "cross");
  } else {
    drawHourglassIcon(context, iconX, iconY, iconSize, COLORS.slate);
  }

  const textX = iconX + iconSize + 14;
  context.textAlign = "left";
  context.fillStyle = COLORS.navy;
  context.font = `800 ${labelFont}px Arial, sans-serif`;
  fillFittedText(context, label.toLocaleUpperCase("id-ID"), textX, y + 42, width - (textX - x) - 12);
  context.fillStyle = COLORS.navyDark;
  context.font = "900 46px Arial, sans-serif";
  context.fillText(String(value), textX, y + 84);
}

type TableColumn = { label: string; width: number; align: "left" | "center" };

function drawAttendanceTable(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  entries: Entry[],
  startIndex: number,
  rowHeight: number,
  headerHeight: number,
  columns: TableColumn[],
) {
  const width = columns.reduce((sum, column) => sum + column.width, 0);
  roundedRect(context, x, y, width, headerHeight, 10);
  context.fillStyle = COLORS.navy;
  context.fill();
  let cursor = x;
  columns.forEach((column) => {
    context.fillStyle = "#ffffff";
    context.font = "900 27px Arial, sans-serif";
    context.textAlign = column.align;
    const textX = column.align === "center" ? cursor + column.width / 2 : cursor + 18;
    context.fillText(column.label, textX, y + headerHeight - 16);
    cursor += column.width;
  });

  entries.forEach((entry, index) => {
    const rowY = y + headerHeight + index * rowHeight;
    context.fillStyle = index % 2 === 0 ? "#ffffff" : COLORS.rowAlt;
    context.fillRect(x, rowY, width, rowHeight);
    context.strokeStyle = COLORS.line;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x, rowY + rowHeight);
    context.lineTo(x + width, rowY + rowHeight);
    context.stroke();

    const kind = entryKind(entry);
    let cellX = x;
    context.fillStyle = COLORS.ink;
    context.font = "800 24px Arial, sans-serif";
    context.textAlign = "center";
    context.fillText(String(startIndex + index + 1), cellX + columns[0].width / 2, rowY + rowHeight / 2 + 8);
    cellX += columns[0].width;

    context.textAlign = "left";
    const nameMaxWidth = columns[1].width - 28;
    let nameFont = 27;
    context.font = `800 ${nameFont}px Arial, sans-serif`;
    while (nameFont > 20 && context.measureText(entry.name).width > nameMaxWidth) {
      nameFont -= 1;
      context.font = `800 ${nameFont}px Arial, sans-serif`;
    }
    context.fillText(entry.name, cellX + 18, rowY + rowHeight / 2 + 9);
    cellX += columns[1].width;

    const statusX = cellX + 18;
    const centerY = rowY + rowHeight / 2;
    const statusLabel: Record<EntryKind, string> = {
      present: "HADIR",
      izin: "IZIN",
      sakit: "SAKIT",
      absent: "TIDAK HADIR",
      pending: "BELUM DIABSEN",
    };
    const statusColor: Record<EntryKind, string> = {
      present: COLORS.ink,
      izin: COLORS.izin,
      sakit: COLORS.sakit,
      absent: COLORS.red,
      pending: COLORS.slate,
    };
    if (kind === "present") {
      drawBadge(context, statusX, centerY, 13, COLORS.green, "check");
    } else if (kind === "izin") {
      drawBadge(context, statusX, centerY, 13, COLORS.izin, "letter");
    } else if (kind === "sakit") {
      drawBadge(context, statusX, centerY, 13, COLORS.sakit, "plus");
    } else if (kind === "absent") {
      drawBadge(context, statusX, centerY, 13, COLORS.red, "cross");
    } else {
      context.beginPath();
      context.arc(statusX, centerY, 13, 0, Math.PI * 2);
      context.fillStyle = COLORS.slate;
      context.fill();
    }
    context.fillStyle = statusColor[kind];
    context.font = "800 22px Arial, sans-serif";
    context.textAlign = "left";
    context.fillText(statusLabel[kind], statusX + 26, centerY + 8);
  });

  context.strokeStyle = COLORS.navy;
  context.lineWidth = 2;
  context.strokeRect(x, y, width, headerHeight + entries.length * rowHeight);
}

function drawFooter(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  rightText: string,
) {
  roundedRect(context, x, y, width, height, 10);
  context.fillStyle = COLORS.navy;
  context.fill();
  context.strokeStyle = COLORS.gold;
  context.lineWidth = 3;
  context.stroke();

  // Aksen emas vertikal di kedua ujung — tidak menutupi teks
  context.fillStyle = COLORS.gold;
  roundedRect(context, x + 22, y + height / 2 - 22, 8, 44, 4);
  context.fill();
  roundedRect(context, x + width - 30, y + height / 2 - 22, 8, 44, 4);
  context.fill();

  context.fillStyle = "#ffffff";
  context.font = "italic 800 30px Arial, sans-serif";
  context.textAlign = "left";
  context.fillText(
    "Tactical Education – Laporan absensi harian",
    x + 50,
    y + height / 2 + 11,
  );
  context.font = "italic 900 30px Arial, sans-serif";
  context.textAlign = "right";
  context.fillText(rightText, x + width - 50, y + height / 2 + 11);
}

export async function renderDailyAttendanceCanvas(meeting: Meeting) {
  const logo = await loadLogo();
  const width = BASE_WIDTH;
  const margin = 26;
  const innerWidth = width - margin * 2;

  const entries = meeting.entries;
  const rows = Math.max(1, Math.ceil(entries.length / 2));
  const headerHeight = 56;
  const rowHeight = 42;
  const cardY = 318;
  const cardHeight = 108;
  const tableTop = cardY + cardHeight + 28;
  const footerHeight = 78;
  const height = tableTop + headerHeight + rows * rowHeight + 26 + footerHeight + 22;

  const { canvas, context } = createDocument(width, height);

  context.fillStyle = COLORS.page;
  context.fillRect(0, 0, width, height);
  const headerBand = 300;
  drawHeaderAccents(context, width, headerBand);

  // Logo bulat besar dengan cincin emas
  const logoR = 130;
  const logoCx = 158;
  const logoCy = 152;
  context.beginPath();
  context.arc(logoCx, logoCy, logoR, 0, Math.PI * 2);
  context.fillStyle = "#ffffff";
  context.fill();
  context.save();
  context.beginPath();
  context.arc(logoCx, logoCy, logoR - 10, 0, Math.PI * 2);
  context.clip();
  const logoSize = (logoR - 12) * 2;
  context.drawImage(
    logo,
    logoCx - logoSize / 2,
    logoCy - logoSize / 2,
    logoSize,
    logoSize,
  );
  context.restore();
  context.beginPath();
  context.arc(logoCx, logoCy, logoR - 5, 0, Math.PI * 2);
  context.strokeStyle = COLORS.gold;
  context.lineWidth = 9;
  context.stroke();

  // Panel kanan
  const panelW = 640;
  const panelH = 196;
  const panelX = width - 20 - panelW;
  const panelY = Math.round((headerBand - panelH) / 2);

  // Judul
  const titleX = 306;
  const smallFont = 44;
  const bigFont = 86;
  const subjectLine = meeting.subjectName
    ? "PELAJARAN " + meeting.subjectName.toLocaleUpperCase("id-ID")
    : "";
  const regionEnd = panelX - 40;
  const regionWidth = regionEnd - titleX;

  context.textAlign = "left";
  context.font = `italic 900 ${smallFont}px 'Arial Black', Arial, sans-serif`;
  context.fillStyle = COLORS.navy;
  context.fillText("TACTICAL EDUKASI", titleX, 106);
  const smallWidth = context.measureText("TACTICAL EDUKASI").width;
  context.fillStyle = COLORS.gold;
  context.fillRect(titleX + smallWidth + 28, 86, 230, 9);

  context.fillStyle = COLORS.navy;
  context.font = `italic 900 ${bigFont}px 'Arial Black', Arial, sans-serif`;
  context.fillText("ABSENSI HARIAN", titleX, 196);

  // Pill nama pelajaran (navy dengan garis emas)
  if (subjectLine) {
    let subjectFont = 50;
    context.font = `italic 900 ${subjectFont}px 'Arial Black', Arial, sans-serif`;
    while (
      subjectFont > 26 &&
      context.measureText(subjectLine).width + 80 > regionWidth
    ) {
      subjectFont -= 2;
      context.font = `italic 900 ${subjectFont}px 'Arial Black', Arial, sans-serif`;
    }
    const textWidth = context.measureText(subjectLine).width;
    const pillHeight = subjectFont + 30;
    const pillY = 214;
    const pillW = textWidth + 80;
    roundedRect(context, titleX, pillY, pillW, pillHeight, pillHeight / 2);
    context.fillStyle = COLORS.navy;
    context.fill();
    context.strokeStyle = COLORS.gold;
    context.lineWidth = 5;
    context.stroke();
    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.fillText(
      subjectLine,
      titleX + pillW / 2,
      pillY + pillHeight / 2 + subjectFont * 0.35,
    );
  }

  roundedRect(context, panelX, panelY, panelW, panelH, 18);
  context.fillStyle = COLORS.navyDark;
  context.fill();
  context.strokeStyle = COLORS.gold;
  context.lineWidth = 6;
  context.stroke();
  const panelCx = panelX + panelW / 2;
  context.textAlign = "center";
  context.fillStyle = "#ffffff";
  context.font = "italic 900 46px 'Arial Black', Arial, sans-serif";
  context.fillText("LAPORAN ABSENSI", panelCx, panelY + 74);
  context.fillStyle = COLORS.gold;
  context.font = "italic 900 32px 'Arial Black', Arial, sans-serif";
  context.fillText("TACTICAL EDUCATION", panelCx, panelY + 124);
  context.strokeStyle = "rgba(242,177,0,0.6)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(panelX + 60, panelY + 148);
  context.lineTo(panelX + panelW - 60, panelY + 148);
  context.stroke();
  const subtitle = [
    formatDate(meeting.date, { day: "numeric", month: "long", year: "numeric" }),
    slotLabel(meeting),
  ]
    .filter(Boolean)
    .join("  •  ");
  context.fillStyle = "#ffffff";
  context.font = "700 28px Arial, sans-serif";
  fillFittedText(context, subtitle, panelCx, panelY + 180, panelW - 70);

  // Kartu ringkasan
  const counts = entries.reduce(
    (result, entry) => {
      result[entryKind(entry)] += 1;
      return result;
    },
    { present: 0, izin: 0, sakit: 0, absent: 0, pending: 0 },
  );
  const cardGap = 16;
  const cardWidth = (innerWidth - cardGap * 5) / 6;
  const cards: Array<
    [string, number, "students" | "present" | "izin" | "sakit" | "absent" | "pending"]
  > = [
    ["Total Siswa", entries.length, "students"],
    ["Hadir", counts.present, "present"],
    ["Izin", counts.izin, "izin"],
    ["Sakit", counts.sakit, "sakit"],
    ["Tidak Hadir", counts.absent, "absent"],
    ["Belum Diabsen", counts.pending, "pending"],
  ];
  cards.forEach(([label, value, kind], index) => {
    drawMetricCard(
      context,
      margin + index * (cardWidth + cardGap),
      cardY,
      cardWidth,
      cardHeight,
      label,
      value,
      kind,
    );
  });

  // Tabel dua kolom
  const columnGap = 24;
  const tableWidth = (innerWidth - columnGap) / 2;
  const noWidth = 58;
  const statusWidth = 230;
  const nameWidth = tableWidth - noWidth - statusWidth;
  const columns: TableColumn[] = [
    { label: "NO", width: noWidth, align: "center" },
    { label: "NAMA", width: nameWidth, align: "left" },
    { label: "STATUS", width: statusWidth, align: "left" },
  ];
  const half = Math.ceil(entries.length / 2);
  const leftEntries = entries.slice(0, half);
  const rightEntries = entries.slice(half);
  drawAttendanceTable(context, margin, tableTop, leftEntries, 0, rowHeight, headerHeight, columns);
  if (rightEntries.length) {
    drawAttendanceTable(
      context,
      margin + tableWidth + columnGap,
      tableTop,
      rightEntries,
      leftEntries.length,
      rowHeight,
      headerHeight,
      columns,
    );
  }

  const now = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Makassar",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date())
    .replace(".", ":");
  drawFooter(
    context,
    margin,
    height - footerHeight - 22,
    innerWidth,
    footerHeight,
    "Dibuat " + now + " WITA",
  );

  return canvas;
}

export async function downloadDailyAttendanceImage(meeting: Meeting) {
  const canvas = await renderDailyAttendanceCanvas(meeting);
  await savePng(
    canvas,
    `Absensi_Harian_${meeting.date}_${safeFilename(meeting.subjectName)}.png`,
  );
}

/* -------------------------------------------------------------------------- */
/* Rekap (harian / mingguan / bulanan)                                         */
/* -------------------------------------------------------------------------- */

type DaySummary = {
  date: string;
  meetings: number;
  present: number;
  izin: number;
  sakit: number;
  absent: number;
  pending: number;
};

function periodTitle(filters: Filters) {
  if (filters.start === filters.end) return "REKAP ABSENSI HARIAN";
  const start = new Date(filters.start + "T00:00:00Z");
  const end = new Date(filters.end + "T00:00:00Z");
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (days <= 8) return "REKAP ABSENSI MINGGUAN";
  const sameMonth = filters.start.slice(0, 7) === filters.end.slice(0, 7);
  if (sameMonth && days >= 26) return "REKAP ABSENSI BULANAN";
  return "REKAP ABSENSI";
}

function summarizeDays(meetings: Meeting[]) {
  const days = new Map<string, DaySummary>();
  const total = { present: 0, izin: 0, sakit: 0, absent: 0, pending: 0 };
  const students = new Set<string>();

  for (const meeting of meetings) {
    const summary = days.get(meeting.date) ?? {
      date: meeting.date,
      meetings: 0,
      present: 0,
      izin: 0,
      sakit: 0,
      absent: 0,
      pending: 0,
    };
    summary.meetings += 1;
    for (const entry of meeting.entries) {
      students.add(entry.studentId);
      const kind = entryKind(entry);
      summary[kind] += 1;
      total[kind] += 1;
    }
    days.set(meeting.date, summary);
  }

  return {
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
    total,
    students: students.size,
  };
}

function drawSummaryBrand(
  context: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  width: number,
  title: string,
  subtitle: string,
) {
  const logoX = 68;
  const logoY = 54;
  const logoHeight = 112;
  const logoWidth = Math.min(150, (logoHeight * logo.width) / logo.height);
  context.drawImage(logo, logoX, logoY, logoWidth, logoHeight);
  const textX = logoX + logoWidth + 28;
  context.textAlign = "left";
  context.fillStyle = COLORS.ink;
  context.font = "700 25px Arial, sans-serif";
  context.fillText("TACTICAL EDUKASI", textX, 91);
  context.font = "700 46px Georgia, serif";
  context.fillText(title, textX, 145);
  context.fillStyle = COLORS.muted;
  context.font = "500 21px Arial, sans-serif";
  fillFittedText(context, subtitle, textX, 181, width - textX - 80);
  context.textAlign = "right";
  context.fillStyle = COLORS.navyDark;
  context.font = "700 16px Arial, sans-serif";
  context.fillText("LAPORAN ABSENSI", width - 72, 79);
  context.fillStyle = COLORS.muted;
  context.font = "500 15px Arial, sans-serif";
  context.fillText("TACTICAL EDUCATION", width - 72, 104);
  context.textAlign = "left";
}

export async function renderAttendanceSummaryCanvas(
  meetings: Meeting[],
  filters: Filters,
  caption: string,
) {
  if (!meetings.length) throw new Error("Belum ada data absensi untuk diunduh.");
  const logo = await loadLogo();
  const width = 1600;
  const margin = 72;
  const tableTop = 426;
  const headerHeight = 56;
  const rowHeight = 54;
  const footerSpace = 90;
  const summary = summarizeDays(meetings);
  const height = Math.max(
    900,
    tableTop + headerHeight + summary.days.length * rowHeight + footerSpace,
  );
  const { canvas, context } = createDocument(width, height);
  context.fillStyle = "#faf9f5";
  context.fillRect(0, 0, width, height);
  context.strokeStyle = COLORS.gold;
  context.lineWidth = 2;
  roundedRect(context, 24, 24, width - 48, height - 48, 22);
  context.stroke();
  context.fillStyle = COLORS.gold;
  context.fillRect(24, 24, width - 48, 5);

  const period = `${formatDate(filters.start, { day: "numeric", month: "short", year: "numeric" })} — ${formatDate(filters.end, { day: "numeric", month: "short", year: "numeric" })}  ·  WITA`;
  drawSummaryBrand(context, logo, width, periodTitle(filters), period);
  context.fillStyle = COLORS.muted;
  context.font = "500 16px Arial, sans-serif";
  fillFittedText(context, caption, margin, 216, width - margin * 2);

  const cardGap = 16;
  const cardWidth = (width - margin * 2 - cardGap * 5) / 6;
  const cardY = 258;
  const summaryCards: Array<
    [string, number, "students" | "present" | "izin" | "sakit" | "absent" | "pending"]
  > = [
    ["Pertemuan", meetings.length, "pending"],
    ["Siswa", summary.students, "students"],
    ["Hadir", summary.total.present, "present"],
    ["Izin", summary.total.izin, "izin"],
    ["Sakit", summary.total.sakit, "sakit"],
    ["Tidak Hadir", summary.total.absent, "absent"],
  ];
  summaryCards.forEach(([label, value, kind], index) => {
    drawMetricCard(context, margin + index * (cardWidth + cardGap), cardY, cardWidth, 100, label, value, kind, 17);
  });

  const columns: TableColumn[] = [
    { label: "TANGGAL", width: 235, align: "left" },
    { label: "PERTEMUAN", width: 130, align: "center" },
    { label: "HADIR", width: 110, align: "center" },
    { label: "IZIN", width: 100, align: "center" },
    { label: "SAKIT", width: 100, align: "center" },
    { label: "TIDAK HADIR", width: 150, align: "center" },
    { label: "BELUM DIABSEN", width: 160, align: "center" },
    {
      label: "TINGKAT KEHADIRAN",
      width: width - margin * 2 - 235 - 130 - 110 - 100 - 100 - 150 - 160,
      align: "left",
    },
  ];
  context.fillStyle = COLORS.navy;
  roundedRect(context, margin, tableTop, width - margin * 2, headerHeight, 12);
  context.fill();
  let x = margin;
  for (const column of columns) {
    context.fillStyle = "#ffffff";
    context.font = "700 14px Arial, sans-serif";
    context.textAlign = column.align;
    context.fillText(column.label, column.align === "center" ? x + column.width / 2 : x + 15, tableTop + 35);
    x += column.width;
  }

  const rowStart = tableTop + headerHeight;
  summary.days.forEach((day, index) => {
    const y = rowStart + index * rowHeight;
    context.fillStyle = index % 2 === 0 ? "#ffffff" : "#f4f2ea";
    context.fillRect(margin, y, width - margin * 2, rowHeight);
    context.strokeStyle = COLORS.line;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(margin, y + rowHeight);
    context.lineTo(width - margin, y + rowHeight);
    context.stroke();

    const cells = [
      formatDate(day.date, { weekday: "short", day: "numeric", month: "short" }),
      String(day.meetings),
      String(day.present),
      String(day.izin),
      String(day.sakit),
      String(day.absent),
      String(day.pending),
    ];
    let cellX = margin;
    context.fillStyle = COLORS.ink;
    context.font = "500 16px Arial, sans-serif";
    cells.forEach((value, cellIndex) => {
      const column = columns[cellIndex];
      context.textAlign = column.align;
      fillFittedText(context, value, column.align === "center" ? cellX + column.width / 2 : cellX + 15, y + 34, column.width - 30);
      cellX += column.width;
    });

    const chartColumn = columns[7];
    const chartX = margin + columns.slice(0, 7).reduce((sum, column) => sum + column.width, 0) + 16;
    const chartWidth = chartColumn.width - 85;
    const counted = day.present + day.absent;
    const ratio = counted ? day.present / counted : 0;
    roundedRect(context, chartX, y + 17, chartWidth, 18, 9);
    context.fillStyle = "#f0efe9";
    context.fill();
    if (ratio > 0) {
      roundedRect(context, chartX, y + 17, chartWidth * ratio, 18, 9);
      context.fillStyle = COLORS.green;
      context.fill();
    }
    context.fillStyle = COLORS.ink;
    context.font = "700 14px Arial, sans-serif";
    context.textAlign = "right";
    context.fillText(counted ? `${Math.round(ratio * 100)}%` : "—", width - margin - 8, y + 32);
  });

  const footerY = height - 68;
  context.strokeStyle = COLORS.line;
  context.beginPath();
  context.moveTo(margin, footerY);
  context.lineTo(width - margin, footerY);
  context.stroke();
  context.fillStyle = COLORS.muted;
  context.font = "500 15px Arial, sans-serif";
  context.textAlign = "left";
  context.fillText("Tactical Education · Rekap absensi", margin, footerY + 27);
  context.textAlign = "right";
  context.fillText(`${summary.days.length} hari dengan pencatatan · ${meetings.length} pertemuan`, width - margin, footerY + 27);

  return canvas;
}

export async function downloadAttendanceSummaryImage(
  meetings: Meeting[],
  filters: Filters,
  caption: string,
) {
  const canvas = await renderAttendanceSummaryCanvas(meetings, filters, caption);
  await savePng(canvas, `Rekap_Absensi_${filters.start}_${filters.end}.png`);
}
