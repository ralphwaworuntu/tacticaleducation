import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ResetPasswordDialog } from '@/components/common/ResetPasswordDialog';
import { apiGet } from '@/lib/api';

type AccountUser = {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MENTOR' | 'MEMBER';
  isActive: boolean;
};

export function AdminAccountPasswordPage({ role }: { role: 'ADMIN' | 'MENTOR' }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AccountUser | null>(null);
  const label = role === 'ADMIN' ? 'Admin' : 'Mentor';
  const query = useQuery({
    queryKey: ['admin-users', role],
    queryFn: () => apiGet<AccountUser[]>(`/admin/users?role=${role}`),
  });
  const term = search.trim().toLocaleLowerCase('id-ID');
  const users = (query.data ?? []).filter((user) =>
    term
      ? [user.name, user.email].some((value) =>
          value.toLocaleLowerCase('id-ID').includes(term),
        )
      : true,
  );

  return (
    <section className="page-shell">
      <PageHeader
        variant="panel"
        eyebrow="Admin"
        title={`Reset Password ${label}`}
        description={`Cari akun ${label.toLowerCase()}, lalu masukkan password baru untuknya.`}
      />
      <Input
        aria-label={`Cari ${label}`}
        placeholder={`Cari nama atau email ${label.toLowerCase()}`}
        className="max-w-md"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <Card>
        <CardContent className="p-3 sm:p-5">
          {query.isError ? (
            <p role="alert">
              Gagal memuat akun.{' '}
              <Button onClick={() => void query.refetch()}>Coba lagi</Button>
            </p>
          ) : query.isLoading ? (
            <p>Memuat akun…</p>
          ) : (
            <div className="admin-table-wrap accounts-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td data-label="Status">{user.isActive ? 'Aktif' : 'Nonaktif'}</td>
                      <td>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelected(user)}
                        >
                          Reset Password
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {!users.length && (
                    <tr>
                      <td colSpan={4}>
                        Tidak ada akun {label.toLowerCase()} yang cocok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-slate-500">
        Catatan: akun Super Admin tidak dapat direset. Setelah disimpan, email dan
        password baru dapat disalin sekaligus.
      </p>
      {selected && (
        <ResetPasswordDialog
          open
          target={selected}
          endpoint={`/admin/users/${selected.id}/reset-password`}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
