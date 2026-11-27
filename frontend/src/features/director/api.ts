import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';

export type MenuGroup = { id: string; label: string };
export type DirectorMenu = {
  no: number;
  slug: string;
  title: string;
  group: string;
  blueprint: string;
  stage: string;
  availability: 'ACTIVE' | 'PLANNED';
};
export type MenuCatalog = { groups: MenuGroup[]; menus: DirectorMenu[] };

export type StaffSnapshot = {
  code: string;
  name: string;
  /** Nama karakter fiktif untuk tampilan. */
  persona: string;
  floor: number;
  duty: string;
  menus: number[];
  status: string;
  statusSince: string;
  task: string;
  taskCount: { aktif: number; antre: number; selesai: number };
  history: Array<{ at: string; status: string; note: string }>;
};
export type OfficeSnapshot = {
  source: 'MOCK';
  simulation: true;
  notice: string;
  version: number;
  generatedAt: string;
  statuses: string[];
  floors: Array<{ level: number; name: string }>;
  staff: StaffSnapshot[];
};

export const DIRECTOR_QUERY = {
  menus: ['director', 'menus'],
  snapshot: ['director', 'office-snapshot'],
} as const;

export function useDirectorMenus() {
  return useQuery({
    queryKey: DIRECTOR_QUERY.menus,
    queryFn: () => apiGet<MenuCatalog>('/director/menus'),
    staleTime: 5 * 60_000,
  });
}

/** Snapshot REST; polling hanya saat tab terlihat. Socket.IO scoped menyusul pada Tahap 07. */
export function useOfficeSnapshot(intervalMs = 5000) {
  return useQuery({
    queryKey: DIRECTOR_QUERY.snapshot,
    queryFn: () => apiGet<OfficeSnapshot>('/director/office/snapshot'),
    refetchInterval: () => (typeof document !== 'undefined' && document.hidden ? false : intervalMs),
    refetchIntervalInBackground: false,
    staleTime: 0,
  });
}
