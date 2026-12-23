import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { apiGet } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { toInputDateTime, type RankingResponse } from './rankingShared';

export function AdminRankingDetailPage({ mentor = false }: { mentor?: boolean }) {
  const [searchParams] = useSearchParams();
  const activity = searchParams.get('activity') ?? 'all';
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';
  const q = searchParams.get('q') ?? '';
  const showTryout = activity === 'all' || activity === 'tryout';
  const showPractice = activity === 'all' || activity === 'practice';
  const showCermat = activity === 'all' || activity === 'cermat';

  const params = useMemo(() => {
    const query = new URLSearchParams();
    if (activity !== 'all') query.set('activity', activity);
    if (startDate) query.set('startDate', startDate);
    if (endDate) query.set('endDate', endDate);
    if (q) query.set('q', q);
    return query.toString();
  }, [activity, endDate, q, startDate]);

  const { data, isLoading } = useQuery({
    queryKey: [mentor ? 'mentor-ranking' : 'admin-ranking', params],
    queryFn: () =>
      apiGet<RankingResponse>(
        `/${mentor ? 'mentor' : 'admin'}/ranking${params ? `?${params}` : ''}`,
      ),
  });

  const backTo = `${mentor ? '/mentor' : '/admin'}/ranking${params ? `?${params}` : ''}`;

  return (
    <section className="page-shell ranking-page">
      <PageHeader
        variant="panel"
        eyebrow={mentor ? 'Mentor' : 'Admin'}
        title="Detail Ranking"
        description="Rincian setiap pengerjaan latihan, tryout, dan kecermatan sesuai filter yang dipilih."
        action={
          <Button asChild variant="outline">
            <Link to={backTo}>Kembali ke Ranking</Link>
          </Button>
        }
      />

      <div className={activity === 'all' ? 'grid gap-4 md:grid-cols-2 2xl:grid-cols-3' : 'grid gap-4'}>
        {showTryout && (
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-slate-900">Detail Tryout</h3>
              {isLoading && <Skeleton className="h-32" />}
              {!isLoading && (
                <div className="space-y-3 text-sm text-slate-600">
                  {(data?.tryouts ?? []).map((item) => (
                    <div key={item.id} className="admin-list-item !p-3">
                      <div className="font-semibold text-slate-900">{item.tryout.name}</div>
                      <div className="text-xs text-slate-500">
                        {item.user.name} - {item.user.email}
                      </div>
                      <div className="mt-2 text-xs text-slate-500">
                        Mulai {toInputDateTime(item.startedAt)} - Selesai{' '}
                        {item.completedAt ? toInputDateTime(item.completedAt) : '-'}
                      </div>
                      <div className="mt-2 font-semibold text-amber-800">
                        {(item.score ?? 0).toFixed(1)}%
                      </div>
                    </div>
                  ))}
                  {!data?.tryouts?.length && (
                    <p className="text-sm text-slate-500">Belum ada data tryout.</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {showPractice && (
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-slate-900">Detail Latihan</h3>
              {isLoading && <Skeleton className="h-32" />}
              {!isLoading && (
                <div className="space-y-3 text-sm text-slate-600">
                  {(data?.practices ?? []).map((item) => (
                    <div key={item.id} className="admin-list-item !p-3">
                      <div className="font-semibold text-slate-900">{item.set.title}</div>
                      <div className="text-xs text-slate-500">
                        {item.user.name} - {item.user.email}
                      </div>
                      <div className="mt-2 text-xs text-slate-500">
                        Mulai {toInputDateTime(item.createdAt)} - Selesai{' '}
                        {item.completedAt ? toInputDateTime(item.completedAt) : '-'}
                      </div>
                      <div className="mt-2 font-semibold text-amber-800">
                        {(item.score ?? 0).toFixed(1)}%
                      </div>
                    </div>
                  ))}
                  {!data?.practices?.length && (
                    <p className="text-sm text-slate-500">Belum ada data latihan.</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {showCermat && (
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-slate-900">Detail Kecermatan</h3>
              {isLoading && <Skeleton className="h-32" />}
              {!isLoading && (
                <div className="space-y-3 text-sm text-slate-600">
                  {(data?.cermat ?? []).map((item) => (
                    <div key={item.id} className="admin-list-item !p-3">
                      <div className="font-semibold text-slate-900">
                        {item.mode === 'LETTER' ? 'Huruf' : item.mode === 'IMAGE' ? 'Gambar' : 'Angka'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.user.name} - {item.user.email}
                      </div>
                      <div className="mt-2 text-xs text-slate-500">
                        Mulai {toInputDateTime(item.startedAt)} - Selesai{' '}
                        {item.finishedAt ? toInputDateTime(item.finishedAt) : '-'}
                      </div>
                      <div className="mt-2 font-semibold text-amber-800">
                        {(item.averageScore ?? 0).toFixed(1)}%
                      </div>
                    </div>
                  ))}
                  {!data?.cermat?.length && (
                    <p className="text-sm text-slate-500">Belum ada data kecermatan.</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}
