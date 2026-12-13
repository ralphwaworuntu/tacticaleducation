import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, apiGet } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { type RankingOptions, type RankingResponse } from './rankingShared';

export function AdminRankingPage({ mentor = false }: { mentor?: boolean }) {
  const { accessToken } = useAuth();
  const [activity, setActivity] = useState('all');
  const showTryout = activity === 'all' || activity === 'tryout';
  const showPractice = activity === 'all' || activity === 'practice';
  const showCermat = activity === 'all' || activity === 'cermat';
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const params = useMemo(() => {
    const query = new URLSearchParams();
    if (activity !== 'all') query.set('activity', activity);
    if (startDate) query.set('startDate', new Date(startDate).toISOString());
    if (endDate) query.set('endDate', new Date(endDate).toISOString());
    if (nameFilter.trim()) query.set('q', nameFilter.trim());
    return query.toString();
  }, [activity, endDate, nameFilter, startDate]);

  const optionsQuery = useQuery({
    queryKey: [mentor ? 'mentor-ranking-options' : 'admin-ranking-options', activity],
    queryFn: () =>
      apiGet<RankingOptions>(
        `/${mentor ? 'mentor' : 'admin'}/ranking/options?activity=${activity}`,
      ),
    enabled: activity !== 'cermat',
  });

  const options = useMemo(() => {
    const rows = [
      ...(optionsQuery.data?.practices ?? []).map((item) => ({ name: item.title, at: item.createdAt })),
      ...(optionsQuery.data?.tryouts ?? []).map((item) => ({ name: item.name, at: item.createdAt })),
    ];
    rows.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
    const seen = new Set<string>();
    return rows
      .map((row) => row.name)
      .filter((name) => (seen.has(name) ? false : (seen.add(name), true)));
  }, [optionsQuery.data]);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: [mentor ? 'mentor-ranking' : 'admin-ranking', params],
    queryFn: () => apiGet<RankingResponse>(`/${mentor ? "mentor" : "admin"}/ranking${params ? `?${params}` : ''}`),
  });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await api.get(`/admin/ranking/export${params ? `?${params}` : ''}`, {
        responseType: 'blob',
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'ranking-summary.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section className="page-shell ranking-page">
      <PageHeader variant="panel"
        eyebrow={mentor ? "Mentor" : "Admin"}
        title={mentor ? "Ranking Siswa" : "Ranking Member"}
        description="Rekapan nilai latihan soal, tryout, dan kecermatan berdasarkan rentang waktu."
        action={
          <Button asChild variant="outline">
            <Link to={`${mentor ? '/mentor' : '/admin'}/ranking/detail${params ? `?${params}` : ''}`}>
              Lihat Detail
            </Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="admin-field-label" htmlFor="ranking-activity">Jenis ranking</label>
              <select id="ranking-activity" value={activity} onChange={(event) => { setActivity(event.target.value); setNameFilter(''); }}
                className="ranking-filter-control h-11 w-full rounded-2xl border px-4 text-sm">
                <option value="all">Semua kegiatan</option>
                <option value="practice">Latihan</option>
                <option value="tryout">Tryout</option>
                <option value="cermat">Kecermatan</option>
              </select>
            </div>
            {[
              { id: 'ranking-start', label: 'Mulai', value: startDate, set: setStartDate },
              { id: 'ranking-end', label: 'Selesai', value: endDate, set: setEndDate },
            ].map(({ id, label, value, set }) => (
              <div key={id}>
                <label className="admin-field-label" htmlFor={id}>{label}</label>
                <div className="ranking-date-field">
                  <Input id={id} className="ranking-filter-control" type="datetime-local" value={value} onChange={(event) => set(event.target.value)} />
                  {!value && <span aria-hidden="true" className="ranking-date-hint">Pilih tanggal dan waktu</span>}
                </div>
              </div>
            ))}
            <div>
              <label className="admin-field-label" htmlFor="ranking-name">Nama latihan / tryout</label>
              <select
                id="ranking-name"
                value={nameFilter}
                disabled={activity === 'cermat'}
                onChange={(event) => setNameFilter(event.target.value)}
                className="ranking-filter-control h-11 w-full rounded-2xl border px-4 text-sm"
              >
                <option value="">
                  {activity === 'cermat'
                    ? 'Tidak berlaku untuk kecermatan'
                    : optionsQuery.isLoading
                      ? 'Memuat daftar…'
                      : 'Semua latihan / tryout'}
                </option>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
              <Button onClick={() => refetch()} disabled={isFetching}>
                {isFetching ? 'Memuat...' : 'Terapkan Filter'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setActivity('all');
                  setStartDate('');
                  setEndDate('');
                  setNameFilter('');
                }}
              >
                Reset
              </Button>
              {!mentor && <Button variant="outline" onClick={handleExport} disabled={isExporting}>
                {isExporting ? 'Mengekspor...' : 'Export CSV'}
              </Button>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-slate-900">Rekapan Per Member</h3>
          {isLoading && <Skeleton className="h-40" />}
          {!isLoading && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    {showTryout && <th>Tryout</th>}
                    {showPractice && <th>Latihan</th>}
                    {showCermat && <th>Kecermatan</th>}
                  </tr>
                </thead>
                <tbody>
                  {(data?.summary ?? []).map((item) => (
                    <tr key={item.user.id}>
                      <td>
                        <div className="font-semibold text-slate-900">{item.user.name}</div>
                        <div className="text-xs text-slate-500">{item.user.email}</div>
                      </td>
                      {showTryout && <td><span className="text-xs font-semibold sm:hidden">Tryout</span>
                        <div className="font-semibold text-accent-amber">{item.tryoutAvg.toFixed(1)}%</div>
                        <div className="text-xs text-slate-500">{item.tryoutCount} sesi</div>
                      </td>}
                      {showPractice && <td><span className="text-xs font-semibold sm:hidden">Latihan</span>
                        <div className="font-semibold text-accent-amber">{item.practiceAvg.toFixed(1)}%</div>
                        <div className="text-xs text-slate-500">{item.practiceCount} sesi</div>
                      </td>}
                      {showCermat && <td><span className="text-xs font-semibold sm:hidden">Kecermatan</span>
                        <div className="font-semibold text-accent-amber">{item.cermatAvg.toFixed(1)}%</div>
                        <div className="text-xs text-slate-500">{item.cermatCount} sesi</div>
                      </td>}
                    </tr>
                  ))}
                  {!data?.summary?.length && (
                    <tr>
                      <td colSpan={activity === 'all' ? 4 : 2} className="py-6 text-center text-slate-500">
                        Belum ada data ranking pada rentang waktu ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

    </section>
  );
}
