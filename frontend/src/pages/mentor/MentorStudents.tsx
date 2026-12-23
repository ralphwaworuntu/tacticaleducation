import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ResetPasswordDialog } from '@/components/common/ResetPasswordDialog';
import { apiGet } from '@/lib/api';

type Student = { id: string; name: string; email: string };

function matches(student: Student, search: string) {
  const term = search.trim().toLocaleLowerCase('id-ID');
  return [student.name, student.email].some((value) => value.toLocaleLowerCase('id-ID').includes(term));
}

function StudentSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Input
      aria-label="Cari siswa"
      placeholder="Cari nama atau email siswa"
      className="max-w-md"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function MentorPasswordPage() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Student | null>(null);
  const query = useQuery({
    queryKey: ['mentor', 'students'],
    queryFn: () => apiGet<Student[]>('/mentor/students'),
  });
  const students = query.data?.filter((student) => matches(student, search)) ?? [];
  return (
    <section className="page-shell">
      <PageHeader
        variant="panel"
        eyebrow="Mentor"
        title="Reset Password"
        description="Cari siswa, lalu masukkan password baru untuknya."
      />
      <StudentSearch value={search} onChange={setSearch} />
      <Card>
        <CardContent className="p-3 sm:p-5">
          {query.isError ? (
            <p role="alert">
              Gagal memuat siswa. <Button onClick={() => void query.refetch()}>Coba lagi</Button>
            </p>
          ) : query.isLoading ? (
            <p>Memuat siswa…</p>
          ) : (
            <div className="admin-table-wrap accounts-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nama siswa</th>
                    <th>Email</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>{student.name}</td>
                      <td>{student.email}</td>
                      <td>
                        <Button size="sm" variant="outline" onClick={() => setSelected(student)}>
                          Reset Password
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {!students.length && (
                    <tr>
                      <td colSpan={3}>Tidak ada siswa yang cocok.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      {selected && (
        <ResetPasswordDialog
          open
          target={selected}
          endpoint={`/mentor/students/${selected.id}/reset-password`}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
