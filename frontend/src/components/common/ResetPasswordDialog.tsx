import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiPost, getApiErrorMessage } from '@/lib/api';

export type ResetPasswordTarget = {
  id: string;
  name: string;
  email: string;
};

type Props = {
  open: boolean;
  target: ResetPasswordTarget | null;
  /** Path endpoint reset, mis. `/admin/users/<id>/reset-password`. */
  endpoint: string;
  onClose: () => void;
};

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function ResetPasswordDialog({ open, target, endpoint, onClose }: Props) {
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      apiPost<{ name: string; email: string; tempPassword: string }>(endpoint, {
        password: password.trim(),
      }),
    onSuccess: (data) => {
      setResult({ email: data.email, password: data.tempPassword });
      toast.success('Password baru disimpan');
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, 'Gagal mereset password')),
  });

  if (!open || !target) return null;

  const tooShort = password.trim().length < 8;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl [overflow-wrap:anywhere] sm:p-6">
        {result ? (
          <>
            <h3 className="text-xl font-semibold text-slate-900">Password baru siap</h3>
            <p className="mt-2 text-sm text-slate-600">
              Bagikan email dan password berikut kepada pemilik akun.
            </p>
            <div className="mt-4 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="text-slate-500">Email</span>
                <span className="break-all text-right font-semibold text-slate-900">
                  {result.email}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-slate-500">Password</span>
                <span className="break-all text-right font-semibold text-slate-900">
                  {result.password}
                </span>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row [&>button]:min-h-11">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={async () => {
                  const ok = await copyToClipboard(
                    `Email: ${result.email}\nPassword: ${result.password}`,
                  );
                  if (ok) {
                    setCopied(true);
                    toast.success('Email & password disalin');
                  } else {
                    toast.error('Gagal menyalin. Silakan salin manual.');
                  }
                }}
              >
                {copied ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <Copy className="mr-2 h-4 w-4" />
                )}
                {copied ? 'Tersalin' : 'Copy email & password'}
              </Button>
              <Button type="button" className="flex-1" onClick={onClose}>
                Selesai
              </Button>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-xl font-semibold text-slate-900">Reset password akun</h3>
            <p className="mt-2 text-sm text-slate-600">
              Masukkan password baru untuk{' '}
              <span className="font-semibold text-slate-900">{target.name}</span> (
              {target.email}).
            </p>
            <label
              className="mt-4 block text-sm font-semibold text-slate-700"
              htmlFor="reset-password-input"
            >
              Password baru
            </label>
            <Input
              id="reset-password-input"
              className="mt-2"
              value={password}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              onChange={(event) => setPassword(event.target.value)}
            />
            <p className="mt-1 text-xs text-slate-500">Minimal 8 karakter.</p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row [&>button]:min-h-11">
              <button
                type="button"
                className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                onClick={onClose}
                disabled={mutation.isPending}
              >
                Batal
              </button>
              <Button
                type="button"
                className="flex-1"
                disabled={tooShort || mutation.isPending}
                onClick={() => mutation.mutate()}
              >
                {mutation.isPending ? 'Menyimpan...' : 'Simpan password'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
