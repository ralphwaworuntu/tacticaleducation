import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPost, getApiErrorMessage } from "@/lib/api";
import { usePackages } from "./useLivePackages";
export function LiveFlag({
  id,
  button = false,
}: {
  id: string;
  button?: boolean;
}) {
  const client = useQueryClient();
  const { data, isFetching } = usePackages();
  const pkg = data?.find((p) => p.id === id);
  const toggle = useMutation({
    mutationFn: (enabled: boolean) =>
      apiPost("/exam-live/packages", { id, enabled }),
    onSuccess: (_, enabled) => {
      client.setQueryData<typeof data>(["live-packages", "ADMIN"], (old) =>
        old?.map((item) => (item.id === id ? { ...item, enabled } : item)),
      );
      if (button)
        toast.success(
          enabled ? "Soal Live diaktifkan" : "Soal Live dinonaktifkan",
        );
      return client.invalidateQueries({ queryKey: ["live-packages"] });
    },
    onError: (e) =>
      toast.error(getApiErrorMessage(e, "Gagal memperbarui paket")),
  });
  if (button) {
    return (
      <>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-pressed={pkg?.enabled}
          aria-label={
            pkg
              ? "Live: " + (pkg.enabled ? "ON" : "OFF") + " · " + pkg.name
              : "Status Live"
          }
          className={
            pkg?.enabled
              ? "border-rose-300 bg-rose-50 text-rose-800 hover:border-rose-400 hover:bg-rose-100 hover:text-rose-900"
              : undefined
          }
          disabled={!pkg || toggle.isPending}
          onClick={() => pkg && toggle.mutate(!pkg.enabled)}
        >
          Live:{" "}
          {toggle.isPending
            ? "Menyimpan…"
            : pkg
              ? pkg.enabled
                ? "ON"
                : "OFF"
              : isFetching
                ? "…"
                : "Tidak tersedia"}
        </Button>
        {pkg?.enabled && (
          <Button asChild size="sm" variant="outline">
            <Link to={"/admin/exam-live?package=" + encodeURIComponent(id)}>
              Buat Sesi
            </Link>
          </Button>
        )}
      </>
    );
  }
  return (
    <label className="flex items-center gap-2 py-2 text-sm font-semibold text-blue-700 dark:text-blue-300">
      <input
        type="checkbox"
        checked={!!pkg?.enabled}
        disabled={!pkg || toggle.isPending}
        onChange={(e) => toggle.mutate(e.target.checked)}
      />{" "}
      Jadikan sebagai Soal Live
    </label>
  );
}

export function PackageLiveField({
  id,
  value,
  onChange,
}: {
  id?: string;
  value?: boolean;
  onChange: (checked: boolean) => void;
}) {
  const packages = usePackages(!!id);
  const stored = packages.data?.find((p) => p.id === id);
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-3 text-sm text-blue-950 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
        disabled={!!id && !stored}
        checked={value ?? stored?.enabled ?? false}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <strong className="block">Jadikan sebagai Soal Live</strong>
        <span className="mt-1 block text-xs">
          {id && !stored
            ? packages.isFetching
              ? "Memuat status Live…"
              : "Status Live tidak tersedia. Muat ulang halaman."
            : "Jika dicentang, paket hanya bisa dikerjakan melalui Tactical Exam Live. Simpan paket untuk menerapkan perubahan."}
        </span>
      </span>
    </label>
  );
}

export function LiveBadge() {
  return (
    <span
      title="Paket khusus Tactical Exam Live"
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold leading-none tracking-wide text-rose-800 dark:bg-rose-950 dark:text-rose-200"
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-400"
      />
      LIVE
    </span>
  );
}
