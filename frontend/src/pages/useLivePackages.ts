import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
type Package = {
  id: string;
  name: string;
  enabled: boolean;
  total: number;
  title?: string;
  available?: number;
  openAt?: string | null;
  closeAt?: string | null;
  seconds: number;
};
export function usePackages(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["live-packages", user?.role],
    queryFn: () => apiGet<Package[]>("/exam-live/packages"),
    enabled,
    staleTime: 5000,
  });
}

export function useLivePackageIds() {
  const { data } = usePackages();
  return useMemo(
    () => new Set(data?.filter((pkg) => pkg.enabled).map((pkg) => pkg.id)),
    [data],
  );
}
