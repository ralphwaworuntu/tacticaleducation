import { useQuery } from '@tanstack/react-query';
import { API_BASE_ORIGIN, apiGet } from '@/lib/api';
import type { MemberTransaction } from '@/types/exam';
import { formatCurrency, formatDate } from '@/utils/format';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';

export function TransactionsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['transactions'], queryFn: () => apiGet<MemberTransaction[]>('/commerce/transactions') });

  if (isLoading || !data) {
    return <Skeleton className="h-72" />;
  }

  const formatPackageName = (trx: MemberTransaction) => (trx.type === 'ADDON' ? trx.addon?.name ?? 'Addon' : trx.package.name);

  const renderActivation = (trx: MemberTransaction) => {
    if (trx.activatedAt) {
      return (
        <div className="flex flex-col text-xs">
          <span>Aktif: {formatDate(trx.activatedAt)}</span>
          {trx.expiresAt ? (
            <span>Berakhir: {formatDate(trx.expiresAt)}</span>
          ) : trx.type === 'ADDON' ? (
            <span>Mengikuti masa aktif membership</span>
          ) : null}
        </div>
      );
    }

    if (trx.type === 'ADDON' && trx.status === 'PAID') {
      return <span className="text-xs text-slate-500">Aktif mengikuti membership</span>;
    }

    return <span className="text-xs text-slate-500">Belum aktif</span>;
  };

  const renderStatus = (trx: MemberTransaction) => {
    const status = {
      PAID: { style: 'status-chip-success', label: 'Lunas' },
      REJECTED: { style: 'status-chip-danger', label: 'Ditolak' },
      PENDING: { style: 'status-chip-warning', label: 'Menunggu' },
    }[trx.status];
    return <span className={`status-chip ${status.style}`}>{status.label}</span>;
  };

  const renderActions = (trx: MemberTransaction) => {
    if (!trx.proofUrl && trx.status === 'PAID') return null;
    return (
      <div className="flex flex-wrap gap-2 xl:justify-end">
        {trx.proofUrl && (
          <Button asChild variant="outline" className="min-h-11 flex-1 px-3 xl:flex-none">
            <a href={`${API_BASE_ORIGIN}${trx.proofUrl}`} target="_blank" rel="noreferrer">
              Lihat Bukti
            </a>
          </Button>
        )}
        {trx.status !== 'PAID' && (
          <Button asChild className="min-h-11 flex-1 px-3 xl:flex-none">
            <Link to={`/app/konfirmasi-pembayaran?code=${encodeURIComponent(trx.code)}`}>Konfirmasi</Link>
          </Button>
        )}
      </div>
    );
  };

  return (
    <section className="page-shell [overflow-wrap:anywhere]">
      <PageHeader title="Riwayat Transaksi" />
      {data.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-sm text-slate-600">Belum ada transaksi.</p>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:hidden">
            {data.map((trx) => (
              <li key={trx.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium">{trx.code}</span>
                  {renderStatus(trx)}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">{formatPackageName(trx)}</h2>
                  <p className="mt-1 text-xs">{trx.type === 'ADDON' ? 'Addon' : trx.package.category} · {formatDate(trx.createdAt)}</p>
                </div>
                <div className="flex flex-1 flex-wrap items-start justify-between gap-2 border-t border-slate-200 pt-3">
                  <div>
                    <p className="text-base font-bold tabular-nums text-slate-900">{formatCurrency(trx.amount)}</p>
                    <p className="text-xs">{trx.method}</p>
                  </div>
                  {renderActivation(trx)}
                </div>
                {renderActions(trx)}
              </li>
            ))}
          </ul>
          <div className="hidden rounded-2xl border border-slate-100 bg-white shadow-sm xl:block">
            <table className="w-full divide-y divide-slate-100 text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="rounded-tl-2xl px-4 py-3">Kode / Tanggal</th>
                  <th className="px-4 py-3">Paket</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Aktivasi</th>
                  <th className="px-4 py-3">Jumlah / Metode</th>
                  <th className="rounded-tr-2xl px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((trx) => (
                  <tr key={trx.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{trx.code}</p>
                      <p className="text-xs">{formatDate(trx.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{formatPackageName(trx)}</p>
                      <p className="text-xs uppercase tracking-wide">{trx.type === 'ADDON' ? 'Addon' : trx.package.category}</p>
                    </td>
                    <td className="px-4 py-3">{renderStatus(trx)}</td>
                    <td className="px-4 py-3">{renderActivation(trx)}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold tabular-nums text-slate-900">{formatCurrency(trx.amount)}</p>
                      <p className="text-xs">{trx.method}</p>
                    </td>
                    <td className="px-4 py-3">{renderActions(trx)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
