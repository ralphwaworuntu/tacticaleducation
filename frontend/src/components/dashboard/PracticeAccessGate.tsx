import { ExamBlockDeadline } from '@/components/dashboard/ExamBlockDeadline';
import { useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useExamBlocks } from '@/hooks/useExamBlocks';
import { apiPost, getApiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

export type PracticeAccess = {
  reportViolation: (reason: string) => void;
  checkBlocks: () => void;
};

export function PracticeAccessGate() {
  const userId = useAuthStore((state) => state.user?.id);
  return <PracticeAccessSession key={userId} storageKey={`practice-pending-block:${userId}`} />;
}

function PracticeAccessSession({ storageKey }: { storageKey: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const blocks = useExamBlocks();
  const block = blocks.data?.find((entry) => entry.type === 'PRACTICE');
  const [pendingReason, setPendingReason] = useState(() => sessionStorage.getItem(storageKey));
  const reporting = useRef(false);
  const [code, setCode] = useState('');

  function clearPending() {
    sessionStorage.removeItem(storageKey);
    setPendingReason(null);
    reporting.current = false;
  }

  const record = useMutation({
    networkMode: 'always',
    mutationFn: async (reason: string) => {
      await apiPost('/exams/blocks', { type: 'PRACTICE', reason });
      await blocks.refetch({ throwOnError: true });
    },
    onSuccess: clearPending,
    onError: () => {
      reporting.current = false;
    },
  });

  function reportViolation(reason: string) {
    if (reporting.current) return;
    reporting.current = true;
    sessionStorage.setItem(storageKey, reason);
    setPendingReason(reason);
    record.mutate(reason);
  }

  const unlock = useMutation({
    mutationFn: () => apiPost('/exams/blocks/unlock', { type: 'PRACTICE', code }),
    onSuccess: async () => {
      clearPending();
      setCode('');
      toast.success('Blokir latihan terbuka kembali');
      if (pathname.endsWith('/mulai')) navigate('/app/latihan-soal', { replace: true });
      await blocks.refetch();
    },
  });

  if (block) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6">
          <h1 className="text-xl font-bold">Akses latihan diblokir</h1>
          {block.reason && <p>Alasan: {block.reason}</p>}
          <p>Waktu pelanggaran: {new Date(block.blockedAt).toLocaleString('id-ID')}</p>
          <ExamBlockDeadline expiresAt={block.expiresAt} />
          <p>Hubungi admin melalui WhatsApp untuk mendapatkan kode buka blokir.</p>
          <form
            className="space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (code.length === 6 && !unlock.isPending) unlock.mutate();
            }}
          >
            <label htmlFor="practice-unlock-code">Kode 6 digit</label>
            <Input
              id="practice-unlock-code"
              className="max-w-xs"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
            />
            {unlock.isError && (
              <p role="alert">
                {getApiErrorMessage(unlock.error, 'Gagal membuka blokir. Silakan coba lagi.')}
              </p>
            )}
            <Button type="submit" disabled={code.length !== 6 || unlock.isPending}>
              {unlock.isPending ? 'Membuka…' : 'Buka Blokir'}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  if (pendingReason) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <h1 className="text-xl font-bold">Latihan dihentikan</h1>
          <p>{pendingReason}</p>
          {record.isPending ? (
            <p role="status">Sedang mencatat pelanggaran…</p>
          ) : (
            <>
              <p role="alert">Pencatatan pelanggaran belum terkonfirmasi.</p>
              <Button onClick={() => reportViolation(pendingReason)}>Coba lagi</Button>
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  if (blocks.isError && !blocks.data) {
    return (
      <section role="alert">
        Gagal memeriksa status blokir latihan.{' '}
        <Button onClick={() => void blocks.refetch()}>Coba lagi</Button>
      </section>
    );
  }
  if (!blocks.data || !blocks.isFetchedAfterMount) return <Skeleton className="h-72" />;

  return (
    <Outlet
      context={{ reportViolation, checkBlocks: () => void blocks.refetch() } satisfies PracticeAccess}
    />
  );
}
