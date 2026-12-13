import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiGet, apiPost } from '@/lib/api';

import { ExamBlockDeadline } from './ExamBlockDeadline';
import type { ExamBlock } from '@/types/exam';
type Block = ExamBlock & { code: string | null; resolvedAt: string | null; user: Student };
type Student = { id: string; name: string; email: string };

function localsMatch(student: Student, search: string) {
  const term = search.trim().toLocaleLowerCase('id-ID');
  return [student.name, student.email].some((value) => value.toLocaleLowerCase('id-ID').includes(term));
}

export function ExamBlocksPage({ portal }: { portal: 'admin' | 'mentor' }) {
  const [search, setSearch] = useState('');
  const admin = portal === 'admin';
  const [history, setHistory] = useState(false);
  const query = useQuery({
    queryKey: [portal, 'blocks', history],
    queryFn: () => apiGet<Block[]>(admin ? '/admin/exams/blocks' + (history ? '?status=otomatis' : '') : '/mentor/blocks'),
    refetchInterval: 15000,
    staleTime: 0,
  });
  const regenerate = useMutation({
    mutationFn: (id: string) => apiPost(`/admin/exams/blocks/${id}/regenerate`),
    onSuccess: () => { toast.success('Kode baru tersedia'); void query.refetch(); },
    onError: () => { toast.error('Gagal memperbarui kode'); void query.refetch(); },
  });
  const blocks = query.data?.filter((block) => localsMatch(block.user, search)) ?? [];
  return (
    <section className="page-shell">
      <PageHeader
        variant="panel"
        eyebrow={admin ? 'Admin' : 'Mentor'}
        title="Kode Buka Blokir"
        description="Cari siswa untuk melihat kode blokir yang masih aktif."
      />
      {admin && <div className="flex gap-2">
        <Button variant={history ? 'outline' : 'primary'} onClick={() => setHistory(false)}>Blokir aktif</Button>
        <Button variant={history ? 'primary' : 'outline'} onClick={() => setHistory(true)}>Dibuka otomatis</Button>
      </div>}
      <Input className="max-w-md" aria-label="Cari siswa" placeholder="Cari nama atau email siswa" value={search} onChange={(event) => setSearch(event.target.value)} />
      <Card>
        <CardContent className="space-y-4 p-6">
          {query.isError ? (
            <p role="alert">
              Gagal memuat kode. <Button onClick={() => void query.refetch()}>Coba lagi</Button>
            </p>
          ) : query.isLoading ? (
            <p>Memuat kode…</p>
          ) : blocks.length === 0 ? (
            <p>Tidak ada blokir yang cocok.</p>
          ) : (
            blocks.map((block) => (
              <article key={block.id} className="admin-list-item space-y-2">
                <h2 className="font-semibold">{block.user.name}</h2>
                <p className="text-sm">{block.user.email}</p>
                <p>
                  {{ TRYOUT: 'Tryout', PRACTICE: 'Latihan', CERMAT: 'Kecermatan' }[block.type]} ·{' '}
                  {block.violationCount} pelanggaran
                </p>
                {!history && <p>
                  Kode aktif:{' '}
                  <strong className="rounded-lg bg-slate-900 px-2 py-1 font-mono text-white">
                    {block.code}
                  </strong>
                </p>}
                <p>Terblokir: {new Date(block.blockedAt).toLocaleString('id-ID')}</p>
                {history ? <p>Dibuka otomatis pada {new Date(block.resolvedAt!).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB</p> : <ExamBlockDeadline expiresAt={block.expiresAt} />}
                {admin && !history && <Button size="sm" disabled={regenerate.isPending} onClick={() => regenerate.mutate(block.id)}>Buat kode baru</Button>}
                <p>Alasan: {block.reason ?? 'Tidak tercatat'}</p>
              </article>
            ))
          )}
        </CardContent>
      </Card>
    </section>
  );
}

