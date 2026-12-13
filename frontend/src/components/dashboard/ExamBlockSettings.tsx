import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiGet, apiPut } from '@/lib/api';
import type { ExamBlockConfig } from '@/types/exam';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function ExamBlockSettings({ portal }: { portal: 'mentor' | 'admin' }) {
  const endpoint = portal === 'mentor' ? '/mentor/exam-block-config' : '/admin/site/exam-block-config';
  const queryClient = useQueryClient();
  const {
    data: blockConfig,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['exam-block-settings', portal],
    queryFn: () => apiGet<ExamBlockConfig>(endpoint),
  });
  const blockForm = useForm<ExamBlockConfig>({
    defaultValues: {
      practiceEnabled: true,
      tryoutEnabled: true,
      examEnabled: true,
      cermatEnabled: true,
    },
  });

  useEffect(() => {
    if (blockConfig) {
      blockForm.reset({
        practiceEnabled: blockConfig.practiceEnabled,
        tryoutEnabled: blockConfig.tryoutEnabled,
        examEnabled: blockConfig.examEnabled,
        cermatEnabled: blockConfig.cermatEnabled ?? true,
      });
    }
  }, [blockConfig, blockForm]);

  const saveBlockConfig = useMutation({
    mutationFn: (values: ExamBlockConfig) => apiPut(endpoint, values),
    onSuccess: () => {
      toast.success('Pengaturan blokir ujian diperbarui');
      queryClient.invalidateQueries({ queryKey: ['exam-block-settings'] });
      queryClient.invalidateQueries({ queryKey: ['exam-block-config', '/exams'] });
      queryClient.invalidateQueries({ queryKey: ['exam-block-config', '/ujian'] });
    },
    onError: () => toast.error('Gagal menyimpan pengaturan blokir'),
  });

  const onSubmitBlockConfig = blockForm.handleSubmit((values) => saveBlockConfig.mutate(values));

  if (isError)
    return (
      <p role="alert">
        Gagal memuat pengaturan blokir. <Button onClick={() => void refetch()}>Coba lagi</Button>
      </p>
    );
  if (!blockConfig) return <Skeleton className="h-72" />;

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div>
          <p className="eyebrow-label">Keamanan ujian</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">Blokir fullscreen</h3>
          <p className="mt-1 text-sm text-slate-500">
            Jika dimatikan, member tidak akan terblokir saat keluar dari fullscreen.
          </p>
        </div>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={onSubmitBlockConfig}>
          <label className="admin-check-row">
            <input type="checkbox" {...blockForm.register('practiceEnabled')} />
            Blokir Latihan Soal
          </label>
          <label className="admin-check-row">
            <input type="checkbox" {...blockForm.register('tryoutEnabled')} />
            Blokir Tryout
          </label>
          <label className="admin-check-row">
            <input type="checkbox" {...blockForm.register('examEnabled')} />
            Blokir Ujian
          </label>
          <label className="admin-check-row">
            <input type="checkbox" {...blockForm.register('cermatEnabled')} />
            Blokir Kecermatan
          </label>
          <div className="md:col-span-2">
            <Button type="submit" disabled={saveBlockConfig.isPending}>
              {saveBlockConfig.isPending ? 'Menyimpan...' : 'Simpan Pengaturan Blokir'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
