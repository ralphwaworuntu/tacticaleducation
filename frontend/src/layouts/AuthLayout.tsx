import { Outlet } from "react-router-dom";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { BackgroundAtmosphere } from "@/components/common/BackgroundAtmosphere";

export function AuthLayout() {
  return (
    <div className="te-atmosphere-shell relative isolate flex min-h-screen items-center overflow-hidden bg-[#f3f6fb] px-4 py-10 sm:py-16">
      <BackgroundAtmosphere />
      <ThemeToggle className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_14%,rgba(52,120,246,0.13),transparent_38%),radial-gradient(ellipse_at_90%_86%,rgba(21,158,155,0.10),transparent_34%)]"
      />
      <div className="mx-auto flex w-full max-w-5xl flex-col items-stretch justify-center gap-6 lg:flex-row lg:items-center lg:gap-10">
        <div className="te-welcome relative w-full overflow-hidden rounded-[2rem] px-7 py-8 text-center text-white shadow-glow sm:px-10 sm:py-10 lg:max-w-md lg:text-left">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full border border-white/15 bg-white/5"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-white/5"
          />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/65">
              Tactical Education
            </p>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Dashboard Member &amp; Tryout Center
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">
              Kelola progres belajar, akses tryout terbaru, dan pantau riwayat
              transaksi dalam satu aplikasi PWA yang siap digunakan di perangkat
              apa pun.
            </p>
            <div className="mt-7 hidden items-center gap-2 text-xs font-semibold text-white/75 lg:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_5px_rgba(110,231,183,0.12)]" />
              Belajar, berlatih, dan pantau progres dalam satu tempat
            </div>
          </div>
        </div>
        <div className="te-card w-full max-w-md self-center rounded-[2rem] border border-slate-200 bg-white p-6 shadow-md sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
