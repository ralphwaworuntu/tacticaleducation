import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { apiGet } from '@/lib/api';

export type AttendanceStatus = 'HADIR' | 'IZIN' | 'SAKIT' | 'ALPA';
export type TutorSession = {
  id: string; date: string; start: string; end: string; title: string; className: string; room: string;
  status: 'TERJADWAL' | 'BERLANGSUNG' | 'SELESAI';
};
export type TutorStudent = { id: string; name: string; className: string };
export type TutorEvaluation = {
  studentId: string; name: string; tryout: number; practice: number; cermat: number; attendance: number; note: string;
};
export type TutorDoc = { id: string; date: string; title: string; kind: 'FOTO' | 'VIDEO' | 'DOKUMEN'; sessionId: string };
export type TutorReport = {
  id: string; date: string; title: string; summary: string; status: 'DRAFT' | 'DIAJUKAN' | 'DISETUJUI' | 'REVISI';
};
export type TutorHistory = { id: string; at: string; action: string; menu: string };
export type TutorPortal = {
  notice: string; simulated: true; tutor: { name: string; subjects: string[] };
  sessions: TutorSession[]; students: TutorStudent[];
  attendance: Record<string, Record<string, AttendanceStatus>>;
  evaluations: TutorEvaluation[]; documents: TutorDoc[]; reports: TutorReport[]; history: TutorHistory[];
};

/** Satu sumber data Portal Tutor (SIMULASI sampai tabel jadwal/absensi/laporan tersedia). */
export function useTutorPortal() {
  return useQuery({ queryKey: ['tutor-portal'], queryFn: () => apiGet<TutorPortal>('/tutor/portal'), staleTime: 60_000 });
}

type LocalState = {
  attendance: Record<string, Record<string, AttendanceStatus>>;
  reports: TutorReport[];
  documents: TutorDoc[];
  history: TutorHistory[];
  setAttendance: (sessionId: string, marks: Record<string, AttendanceStatus>) => void;
  addReport: (report: TutorReport) => void;
  addDocument: (doc: TutorDoc) => void;
  log: (action: string, menu: string) => void;
};

/** Perubahan lokal sesi ini saja (SIMULASI): tidak dikirim ke server dan hilang saat sesi berakhir. */
export const useTutorLocal = create<LocalState>(set => ({
  attendance: {}, reports: [], documents: [], history: [],
  setAttendance: (sessionId, marks) => set(state => ({ attendance: { ...state.attendance, [sessionId]: marks } })),
  addReport: report => set(state => ({ reports: [report, ...state.reports] })),
  addDocument: doc => set(state => ({ documents: [doc, ...state.documents] })),
  log: (action, menu) => set(state => ({
    history: [{ id: `LOCAL-${state.history.length + 1}`, at: new Date().toISOString().slice(0, 16).replace('T', ' '), action, menu }, ...state.history],
  })),
}));
