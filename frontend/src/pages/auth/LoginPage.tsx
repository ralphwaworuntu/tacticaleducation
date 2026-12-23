import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { Location } from 'react-router-dom';
import { toast } from 'sonner';
import { AxiosError } from 'axios';
import { apiPost } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { portalHome, type AuthUser } from '@/store/auth';
import type { ApiResponse } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useContactConfig } from '@/hooks/useContactConfig';
import { PageHeader } from '@/components/common/PageHeader';

const loginSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(8, 'Minimal 8 karakter'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession } = useAuth();
  const [forgotOpen, setForgotOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { data: contact } = useContactConfig();
  const whatsappNumber = contact?.whatsappConsult ?? contact?.whatsappPrimary ?? '6281234567890';
  const whatsappHref = `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}`;

  const mutation = useMutation({
    mutationFn: (values: LoginValues) => apiPost<{ user: AuthUser; accessToken: string; refreshToken: string }>('/auth/login', values),
    onSuccess: (payload) => {
      setSession(payload);
      toast.success('Login berhasil, selamat datang kembali!');
      const defaultPath = portalHome(payload.user.role);
      const returnPath = (location.state as { from?: Location })?.from?.pathname;
      const redirectTo = payload.user.role === 'MEMBER' && returnPath ? returnPath : defaultPath;
      navigate(redirectTo, { replace: true });
    },
    onError: (error) => {
      const axiosError = error as AxiosError<ApiResponse<unknown> & { details?: { code?: string; email?: string } }>;
      const code = axiosError.response?.data?.details?.code;
      if (code === 'EMAIL_NOT_VERIFIED') {
        const targetEmail = axiosError.response?.data?.details?.email || form.getValues('email');
        toast.error('Email belum diverifikasi. Silakan cek inbox Anda.');
        navigate('/auth/verify', { state: { email: targetEmail } });
        return;
      }
      if (code === 'ACCOUNT_DISABLED') {
        toast.error('Akun Anda dinonaktifkan. Hubungi admin untuk mengaktifkannya kembali.');
        return;
      }
      toast.error('Gagal login, periksa kembali data Anda.');
    },
  });

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => navigate('/')} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
      </button>
      <PageHeader
        title="Masuk ke Dashboard"
        description="Gunakan email dan password yang telah terdaftar."
      />
      <form className="space-y-4" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email</label>
          <Input id="login-email" autoComplete="username" type="email" {...form.register('email')} />
          {form.formState.errors.email && <p className="mt-1 text-xs text-red-500">{form.formState.errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-slate-700">Password</label>
          <div className="relative">
            <Input
              id="login-password"
              autoComplete="current-password"
              type={showPassword ? 'text' : 'password'}
              className="pr-12"
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-xl text-slate-600 transition hover:text-slate-900"
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.password && <p className="mt-1 text-xs text-red-500">{form.formState.errors.password.message}</p>}
        </div>
        <div className="!my-1 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setForgotOpen((prev) => !prev)}
            aria-expanded={forgotOpen}
            className="min-h-11 text-sm font-semibold text-brand-600 underline-offset-4 hover:underline"
          >
            Lupa password?
          </button>
        </div>
        {forgotOpen && (
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-xs text-brand-800">
            <p className="font-semibold">Silahkan Konfirmasi ke Admin.</p>
            <p className="mt-2">
              Admin akan mengirimkan password baru kamu. Setelah itu, silahkan ubah password di pengaturan akun bagian kanan atas dashboard.
            </p>
            <a href={whatsappHref} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline">
              Hubungi Admin via WhatsApp
            </a>
          </div>
        )}
        <Button type="submit" className="!mt-0 w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Memproses...' : 'Masuk'}
        </Button>
      </form>
      <p className="text-center text-sm text-slate-500">
        Belum punya akun?{' '}
        <Link to="/auth/register" className="inline-flex min-h-11 items-center font-semibold text-brand-600 underline underline-offset-4">
          Daftar sekarang
        </Link>
      </p>
    </div>
  );
}
