export function ExamBlockDeadline({ expiresAt }: { expiresAt: string }) {
  const time = new Date(expiresAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
  return <p className="text-sm">Terbuka otomatis pada <time dateTime={expiresAt}>{time} WIB</time></p>;
}
