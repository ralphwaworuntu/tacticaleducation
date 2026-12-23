import { Outlet } from "react-router-dom";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { BackgroundAtmosphere } from "@/components/common/BackgroundAtmosphere";

export function AuthLayout() {
  return (
    <div className="te-atmosphere-shell relative isolate flex min-h-dvh items-center bg-[#f3f6fb] px-4 pb-6 pt-16 lg:py-20">
      <BackgroundAtmosphere />
      <ThemeToggle className="absolute right-4 top-2.5 z-20 h-11 w-11 lg:right-6 lg:top-5" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_14%,rgba(52,120,246,0.13),transparent_38%),radial-gradient(ellipse_at_90%_86%,rgba(21,158,155,0.10),transparent_34%)]"
      />
      <div className="mx-auto flex w-full min-w-0 max-w-md flex-col items-stretch justify-center gap-4 lg:max-w-5xl lg:flex-row lg:items-center lg:gap-10">
        <div className="te-welcome relative w-full overflow-hidden rounded-2xl px-4 py-4 text-center text-white shadow-glow lg:max-w-md lg:rounded-[2rem] lg:p-10 lg:text-left">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full border border-white/15 bg-white/5"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-white/5"
          />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/90">
              Tactical Education
            </p>
            <p className="mt-1 text-balance text-lg font-extrabold tracking-tight lg:mt-4 lg:text-4xl">
              Dashboard Member &amp; Tryout Center
            </p>
            <p className="mt-4 hidden text-base leading-relaxed text-white/90 lg:block">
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
        <div className="te-card w-full min-w-0 max-w-md self-center rounded-2xl border border-slate-200 bg-white p-4 shadow-md [overflow-wrap:anywhere] sm:rounded-[2rem] sm:p-7 [&_input]:!text-base [&_textarea]:!text-base [&_.text-red-500]:text-red-700 dark:[&_.text-red-500]:text-red-300">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
