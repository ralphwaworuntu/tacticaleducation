import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet, getApiErrorMessage } from "@/lib/api";
import { PageHeader } from "@/components/common/PageHeader";
import "./attendance.css";

export const root = "/attendance";
export const statuses = [
  "Belum diabsen",
  "Hadir",
  "Izin",
  "Sakit",
  "Alpa",
  "Tidak hadir Sesi 1",
] as const;
export type Status = (typeof statuses)[number];
export type Person = { id: string; name: string };
export type Teacher = Person & { active: boolean };
export type Subject = Teacher & { combined: boolean };
export type Entry = {
  studentId: string;
  name: string;
  status: Status;
  slot: number | null;
  note: string;
};
export type Session = {
  slot: number;
  teacherId: string;
  teacherName: string;
  actorName: string;
  savedAt: string;
};
export type Meeting = {
  id: string;
  date: string;
  subjectId: string;
  subjectName: string;
  combined: boolean;
  version: number;
  closed: boolean;
  entries: Entry[];
  sessions: Session[];
};
export const slotName = (slot: number) =>
  slot === 0 ? "Sesi Gabungan" : "Sesi " + slot;
export const dateWita = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const timeWita = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Makassar" }) +
  " WITA";
export function shiftDay(date: string, days: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function useCatalog() {
  return useQuery({
    queryKey: ["attendance-catalog", location.pathname.split("/")[1]],
    queryFn: () =>
      apiGet<{ subjects: Subject[]; teachers: Teacher[] }>(root + "/catalog"),
  });
}
export function useTask() {
  const [busy, setBusy] = useState(false);
  async function run(task: () => Promise<void>) {
    setBusy(true);
    try {
      await task();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Operasi gagal. Silakan coba lagi."));
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}
export function Shell({
  title,
  action,
  description,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={"page-shell attendance" + (description ? " attendance-dashboard" : "")}>
      <PageHeader
        variant="panel"
        eyebrow={location.pathname.startsWith("/mentor") ? "Mentor" : "Admin"}
        description={description}
        title={title}
        action={action}
      />
      {children}
    </section>
  );
}
