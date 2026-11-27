import {
  Activity, BadgeCheck, Bot, Building2, CalendarDays, ClipboardCheck, Clapperboard, Coins, FileText,
  Files, FolderArchive, GraduationCap, History, LayoutTemplate, Library, LineChart, ListChecks,
  MonitorPlay, Package, Scale, Settings, Share2, ShieldCheck, Timer, UserRound, Users, Wallet, Zap,
  BookOpen,
  type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  'kantor-ai': Building2,
  'ai-manager': Bot,
  'personel-ai': Users,
  task: ListChecks,
  'akun-tutor': GraduationCap,
  'akun-siswa': UserRound,
  'paket-siswa': Package,
  jadwal: CalendarDays,
  absensi: ClipboardCheck,
  'laporan-harian': FileText,
  dokumentasi: FolderArchive,
  materi: BookOpen,
  'bank-soal': Library,
  'live-quiz': Zap,
  evaluasi: LineChart,
  keuangan: Wallet,
  'creative-studio': Clapperboard,
  'konten-sosial': Share2,
  'master-template': LayoutTemplate,
  'pusat-dokumen': Files,
  persetujuan: BadgeCheck,
  'token-budget': Coins,
  analyst: Scale,
  monitoring: Activity,
  'riwayat-pengembangan': History,
  rendering: MonitorPlay,
  otomatisasi: Timer,
  keamanan: ShieldCheck,
  pengaturan: Settings,
};

export function menuIcon(slug: string): LucideIcon {
  return icons[slug] ?? Building2;
}
