import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Search, ArrowUpDown, X } from "lucide-react";
import { api, apiGet, apiPatch, apiPost } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/common/PageHeader";
import type { AuthUser } from "@/store/auth";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: "ADMIN" | "MEMBER";
  isActive: boolean;
  createdAt: string;
  memberArea?: { slug: string } | null;
};

type UserSort = "newest" | "oldest" | "name-asc" | "name-desc";

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { setSession, accessToken } = useAuth();
  const [statusConfirm, setStatusConfirm] = useState<{
    user: AdminUser;
    nextStatus: boolean;
  } | null>(null);
  const [resetConfirm, setResetConfirm] = useState<AdminUser | null>(null);
  const [resetResult, setResetResult] = useState<{
    userId: string;
    tempPassword: string;
  } | null>(null);
  const [impersonateConfirm, setImpersonateConfirm] =
    useState<AdminUser | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<UserSort>("newest");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => apiGet<AdminUser[]>("/admin/users"),
  });

  const mutation = useMutation({
    mutationFn: (payload: { id: string; role: "ADMIN" | "MEMBER" }) =>
      apiPatch(`/admin/users/${payload.id}/role`, { role: payload.role }),
    onSuccess: () => {
      toast.success("Role pengguna diperbarui");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: () => toast.error("Gagal memperbarui role"),
  });

  const statusMutation = useMutation({
    mutationFn: (payload: { id: string; isActive: boolean }) =>
      apiPatch(`/admin/users/${payload.id}/status`, {
        isActive: payload.isActive,
      }),
    onSuccess: () => {
      toast.success("Status akun diperbarui");
      setStatusConfirm(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: () => toast.error("Gagal memperbarui status akun"),
  });

  const resetMutation = useMutation({
    mutationFn: (payload: { id: string }) =>
      apiPost<{ userId: string; tempPassword: string }>(
        `/admin/users/${payload.id}/reset-password`,
      ),
    onSuccess: (payload) => {
      toast.success("Password baru berhasil dibuat");
      setResetConfirm(null);
      setResetResult(payload);
    },
    onError: () => toast.error("Gagal mereset password"),
  });

  const impersonateMutation = useMutation({
    mutationFn: (payload: { id: string }) =>
      apiPost<{ user: AuthUser; accessToken: string; refreshToken: string }>(
        `/admin/users/${payload.id}/impersonate`,
      ),
    onSuccess: (payload) => {
      setImpersonateConfirm(null);
      setSession(payload);
      toast.success("Mengakses dashboard member.");
      navigate("/app");
    },
    onError: () => toast.error("Gagal membuka dashboard member"),
  });

  const users = useMemo(() => data ?? [], [data]);
  const visibleUsers = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase("id-ID");
    return users
      .filter((user) => {
        if (!query) return true;
        return [
          user.name,
          user.email,
          user.phone ?? "",
          user.role,
          user.memberArea?.slug ?? "",
        ]
          .join(" ")
          .toLocaleLowerCase("id-ID")
          .includes(query);
      })
      .sort((a, b) => {
        if (sortBy === "name-asc")
          return a.name.localeCompare(b.name, "id-ID", { sensitivity: "base" });
        if (sortBy === "name-desc")
          return b.name.localeCompare(a.name, "id-ID", { sensitivity: "base" });
        const dateDifference =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return sortBy === "newest" ? -dateDifference : dateDifference;
      });
  }, [users, searchTerm, sortBy]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await api.get("/admin/users/export", {
        responseType: "blob",
        headers: accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : undefined,
      });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "manajemen-pengguna.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      toast.error("Gagal mengunduh CSV pengguna");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section className="page-shell">
      <PageHeader
        variant="panel"
        eyebrow="Admin"
        title="Manajemen Pengguna"
        description="Promosikan mentor menjadi admin atau pantau member aktif."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={handleExport}
            isLoading={isExporting}
          >
            Download CSV
          </Button>
        }
      />
      <Card>
        <CardContent className="space-y-4 p-6">
          {isLoading && <Skeleton className="h-48" />}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-md">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Cari nama, email, telepon, role..."
                aria-label="Cari pengguna"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              )}
            </label>
            <div className="flex items-center gap-2">
              <ArrowUpDown
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-slate-400"
              />
              <label htmlFor="users-sort" className="sr-only">
                Urutkan pengguna
              </label>
              <select
                id="users-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as UserSort)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100 sm:w-auto"
              >
                <option value="newest">Terbaru bergabung</option>
                <option value="oldest">Terlama bergabung</option>
                <option value="name-asc">Nama A–Z</option>
                <option value="name-desc">Nama Z–A</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-slate-500" aria-live="polite">
            Menampilkan {visibleUsers.length} dari {users.length} pengguna
          </p>
          <div
            className="admin-table-wrap admin-users-table-wrap"
            role="region"
            aria-label="Daftar pengguna"
            tabIndex={0}
          >
            <table className="admin-table admin-users-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Telepon</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Kode Akses</th>
                  <th>Bergabung</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((user) => {
                  const roleDisabled = user.name === "Super Admin";
                  const statusDisabled = roleDisabled;
                  const impersonateDisabled =
                    roleDisabled || user.role !== "MEMBER";
                  return (
                    <tr
                      key={user.id}
                      className={roleDisabled ? "user-row-locked" : undefined}
                    >
                      <td className="whitespace-nowrap font-medium text-slate-900">
                        {user.name}
                      </td>
                      <td className="whitespace-nowrap">{user.email}</td>
                      <td className="whitespace-nowrap">{user.phone ?? "-"}</td>
                      <td>
                        <select
                          className="min-w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                          value={user.role}
                          disabled={roleDisabled || mutation.isPending}
                          onChange={(event) =>
                            mutation.mutate({
                              id: user.id,
                              role: event.target.value as "ADMIN" | "MEMBER",
                            })
                          }
                        >
                          <option value="MEMBER">MEMBER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                            user.isActive
                              ? "status-chip status-chip-success"
                              : "status-chip bg-slate-100 text-slate-600"
                          } ${statusDisabled ? "opacity-50" : ""}`}
                          disabled={statusDisabled || statusMutation.isPending}
                          onClick={() =>
                            setStatusConfirm({
                              user,
                              nextStatus: !user.isActive,
                            })
                          }
                        >
                          {user.isActive ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>
                      <td>{user.memberArea?.slug ?? "-"}</td>
                      <td className="whitespace-nowrap">
                        {new Date(user.createdAt).toLocaleDateString("id-ID")}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={roleDisabled || resetMutation.isPending}
                            onClick={() => setResetConfirm(user)}
                          >
                            Reset Password
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={
                              impersonateDisabled ||
                              impersonateMutation.isPending
                            }
                            onClick={() => setImpersonateConfirm(user)}
                          >
                            Masuk Dashboard
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!isLoading && visibleUsers.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500">
                      {searchTerm
                        ? `Tidak ada pengguna yang cocok dengan “${searchTerm}”.`
                        : "Belum ada pengguna."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      <ConfirmDialog
        open={Boolean(statusConfirm)}
        title={
          statusConfirm?.nextStatus
            ? "Aktifkan akun ini?"
            : "Nonaktifkan akun ini?"
        }
        description={
          statusConfirm?.nextStatus
            ? "Pengguna akan kembali dapat mengakses dashboard setelah diaktifkan."
            : "Pengguna tidak dapat login hingga Anda mengaktifkannya kembali."
        }
        confirmText={statusConfirm?.nextStatus ? "Aktifkan" : "Nonaktifkan"}
        cancelText="Batal"
        loading={statusMutation.isPending}
        onConfirm={() => {
          if (!statusConfirm) return;
          statusMutation.mutate({
            id: statusConfirm.user.id,
            isActive: statusConfirm.nextStatus,
          });
        }}
        onCancel={() => {
          if (statusMutation.isPending) return;
          setStatusConfirm(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(resetConfirm)}
        title="Reset password member?"
        description="Sistem akan membuat password baru. Bagikan password ini secara aman kepada member."
        confirmText="Reset"
        cancelText="Batal"
        loading={resetMutation.isPending}
        onConfirm={() => {
          if (!resetConfirm) return;
          resetMutation.mutate({ id: resetConfirm.id });
        }}
        onCancel={() => {
          if (resetMutation.isPending) return;
          setResetConfirm(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(resetResult)}
        title="Password baru siap"
        description={
          resetResult ? `Password sementara: ${resetResult.tempPassword}` : ""
        }
        confirmText="Saya sudah catat"
        cancelText="Tutup"
        loading={false}
        onConfirm={() => setResetResult(null)}
        onCancel={() => setResetResult(null)}
      />
      <ConfirmDialog
        open={Boolean(impersonateConfirm)}
        title="Masuk sebagai member?"
        description="Anda akan beralih ke akun member dan sesi admin akan tergantikan pada perangkat ini."
        confirmText="Lanjutkan"
        cancelText="Batal"
        loading={impersonateMutation.isPending}
        onConfirm={() => {
          if (!impersonateConfirm) return;
          impersonateMutation.mutate({ id: impersonateConfirm.id });
        }}
        onCancel={() => {
          if (impersonateMutation.isPending) return;
          setImpersonateConfirm(null);
        }}
      />
    </section>
  );
}
