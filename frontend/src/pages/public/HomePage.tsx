import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { API_BASE_ORIGIN, apiGet } from "@/lib/api";
import type { HomeContent } from "@/types/content";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { SectionHeader } from "@/components/common/PageHeader";
import { formatCurrency } from "@/utils/format";

export function HomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["home-content"],
    queryFn: () => apiGet<HomeContent>("/landing/home"),
  });

  const heroImage = data?.hero.imageUrl
    ? data.hero.imageUrl.startsWith("http")
      ? data.hero.imageUrl
      : `${API_BASE_ORIGIN}${data.hero.imageUrl}`
    : "/Alumni.png";

  const heroSlides = useMemo(() => {
    if (!data?.hero.slides || data.hero.slides.length === 0) {
      return [{ id: "fallback", imageUrl: heroImage }];
    }
    return data.hero.slides;
  }, [data?.hero.slides, heroImage]);
  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full" />
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="page-shell space-y-16">
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <Reveal delay={0}>
            <p className="eyebrow-label">No.1 NTT Bimbel Taktis</p>
          </Reveal>
          <Reveal delay={550}>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 md:text-5xl">
              {data.hero.title}
            </h1>
          </Reveal>
          <Reveal delay={1100}>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">
              {data.hero.subtitle}
            </p>
          </Reveal>
          <Reveal delay={1650}>
            <div className="mt-8 grid w-full max-w-[34rem] grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <Button size="lg" asChild>
                <Link
                  to={data.hero.ctaPrimary.href}
                  className="w-full justify-center"
                >
                  {data.hero.ctaPrimary.label}
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link
                  to={data.hero.ctaSecondary.href}
                  className="w-full justify-center"
                >
                  {data.hero.ctaSecondary.label}
                </Link>
              </Button>
            </div>
          </Reveal>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
            {data.stats.map((stat, index) => (
              <Reveal key={stat.label} delay={2200 + index * 350}>
                <div className="surface-card h-full px-3 py-3">
                  <p className="text-2xl font-bold text-slate-900">
                    {stat.value.toLocaleString("id-ID")}
                  </p>
                  <p className="text-sm text-slate-500">{stat.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal delay={0}>
          <HeroImageSlider
            key={heroSlides.map((slide) => slide.id).join(":")}
            slides={heroSlides}
          />
        </Reveal>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Reveal>
          <Card>
            <CardContent className="p-6">
              <SectionHeader
                eyebrow="Kenapa Harus Bimbel?"
                title="Problem casis yang paling sering ditemui"
              />
              <ul className="mt-4 space-y-3 text-slate-600">
                {[
                  "Informasi pendaftaran yang berubah-ubah",
                  "Kuota terbatas & persaingan ketat",
                  "Kurang latihan soal & evaluasi berkala",
                  "Belum terbiasa dengan sistem CAT modern",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-brand-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Reveal>
        <Reveal delay={350}>
          <Card>
            <CardContent className="p-6">
              <SectionHeader
                eyebrow="Kenapa Tactical?"
                title="Solusi terintegrasi dalam satu dashboard"
              />
              <ul className="mt-4 space-y-3 text-slate-600">
                {data.reasons.map((reason) => (
                  <li key={reason} className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-emerald-500" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Reveal>
      </section>

      <section>
        <Reveal>
          <SectionHeader
            eyebrow="Paket Bimbel"
            title="Pilih jalur sesuai fokus tes kamu"
            action={
              <Button variant="ghost" asChild className="hidden md:inline-flex">
                <Link to="/paket-bimbel">Lihat semua paket</Link>
              </Button>
            }
          />
        </Reveal>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {data.packages.map((pkg, index) => (
            <Reveal key={pkg.name} delay={500 + index * 350}>
              <Card className="h-full">
                <CardContent className="flex h-full flex-col gap-4 p-4 [overflow-wrap:anywhere] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs uppercase tracking-widest text-slate-500">
                        {pkg.category}
                      </p>
                      <h3 className="text-xl font-semibold text-slate-900">
                        {pkg.name}
                      </h3>
                    </div>
                    {pkg.badgeLabel && <Badge>{pkg.badgeLabel}</Badge>}
                  </div>
                  <p className="text-sm text-slate-600">{pkg.description}</p>
                  <p className="text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                    {formatCurrency(pkg.price)}
                  </p>
                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <Button asChild className="px-2">
                      <Link to="/auth/register">Daftar</Link>
                    </Button>
                    <Button variant="outline" asChild className="px-2">
                      <Link to="/paket-bimbel">Lihat paket</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="grid gap-10 md:grid-cols-2">
        <div>
          <Reveal>
            <SectionHeader
              eyebrow="Kelas Bimbel Itu Apa Sih?"
              title="Satu tempat untuk teori, simulasi, dan mentoring"
              titleClassName="text-2xl sm:text-3xl"
            />
          </Reveal>
          <Reveal delay={350}>
            <p className="mt-4 text-slate-600">
              Tactical Education lahir dari kebutuhan casis yang ingin belajar
              secara fokus, personal, dan terukur. Kami menyatukan materi video,
              modul interaktif, tryout CAT, hingga pendampingan mentor dalam satu
              PWA.
            </p>
          </Reveal>
          <Reveal delay={700}>
            <p className="mt-3 text-slate-600">
              Sistem adaptif kami membaca progresmu dan menyiapkan rekomendasi
              latihan berikutnya sehingga setiap menit belajar tetap efektif.
            </p>
          </Reveal>
        </div>
        <Reveal delay={350}>
          <Card className="bg-slate-900 text-white">
            <CardContent className="space-y-4 p-6">
              <h3 className="text-2xl font-semibold">Keunggulan Platform</h3>
              <ul className="space-y-3 text-slate-200">
                {[
                  "Dashboard tryout & pembahasan otomatis",
                  "Tracking skor dan rekomendasi belajar",
                  "Akses materi lintas perangkat (PWA)",
                  "Komunitas dan afiliasi member get member",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-brand-300" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Reveal>
      </section>

      <section>
        <Reveal>
          <SectionHeader eyebrow="Testimoni" title="Cerita dari para alumni" />
        </Reveal>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {data.testimonials.map((item, index) => (
            <Reveal key={item.id} delay={500 + index * 300}>
              <Card>
                <CardContent className="space-y-3 p-6">
                  <p className="text-sm text-slate-600">“{item.message}”</p>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.name}
                    </p>
                    {item.role && (
                      <p className="text-xs text-slate-500">{item.role}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section>
        <Reveal>
          <SectionHeader
            eyebrow="Video Pembelajaran"
            title="Simak highlight kelas kami"
          />
        </Reveal>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {data.videos.map((video, index) => (
            <Reveal key={video.id} delay={500 + index * 300}>
              <div className="surface-card overflow-hidden">
                <div className="aspect-video">
                  <iframe
                    title={video.title}
                    src={video.embedUrl}
                    className="h-full w-full"
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {video.title}
                  </p>
                  {video.description && (
                    <p className="text-xs text-slate-500">{video.description}</p>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}

function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    if (typeof window.IntersectionObserver !== "function") {
      const frame = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsVisible(true);
        observer.unobserve(entry.target);
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const style = {
    "--te-reveal-delay": `${Math.min(Math.max(delay, 0), 4200)}ms`,
  } as CSSProperties;

  return (
    <div
      ref={elementRef}
      className={`te-reveal${isVisible ? " is-visible" : ""}`}
      style={style}
    >
      {children}
    </div>
  );
}

type HeroSlideItem = { id: string; imageUrl: string };

function HeroImageSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [failedSlides, setFailedSlides] = useState<string[]>([]);

  useEffect(() => {
    if (slides.length <= 1) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="hero-tech-stage relative">
      <div className="relative aspect-square w-full overflow-hidden rounded-[2rem] border border-white/80 bg-slate-900 shadow-[0_28px_70px_-28px_rgba(15,23,42,0.48)] sm:rounded-[2.5rem]">
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_78%_18%,rgba(96,165,250,0.42),transparent_34%),linear-gradient(145deg,#102a43_4%,#17336b_54%,#2563eb_130%)]"
        >
          <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full border border-white/15 bg-white/[0.04]" />
          <div className="absolute -bottom-24 -left-20 h-80 w-80 rounded-full border border-white/15 bg-white/[0.04]" />
          <div className="absolute inset-x-8 bottom-8 rounded-2xl border border-white/15 bg-slate-950/80 p-5 text-white sm:inset-x-10 sm:bottom-10 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-blue-100/75">
              Tactical Education
            </p>
            <p className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
              Persiapan terarah. Progres terukur.
            </p>
            <p className="mt-1 text-xs text-white/70 sm:text-sm">
              Latihan, tryout, dan evaluasi dalam satu platform.
            </p>
          </div>
        </div>
        {slides.map((slide, index) =>
          failedSlides.includes(slide.id) ? null : (
            <img
              key={slide.id}
              src={slide.imageUrl}
              alt=""
              loading={index === 0 ? "eager" : "lazy"}
              onError={() =>
                setFailedSlides((current) =>
                  current.includes(slide.id) ? current : [...current, slide.id],
                )
              }
              className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ${index === activeSlide ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}
            />
          ),
        )}
      </div>
      <div className="pointer-events-none absolute inset-3 rounded-[1.6rem] border border-white/30 shadow-[inset_0_40px_80px_rgba(255,255,255,0.1)] sm:inset-4 sm:rounded-[2rem]" />
      <div className="pointer-events-none absolute -inset-3 -z-10 rounded-[3rem] bg-gradient-to-br from-brand-100 via-blue-100/50 to-teal-100/60 blur-3xl" />
      {slides.length > 1 && (
          <div className="absolute inset-x-2 bottom-3 flex flex-wrap items-center justify-center">
          {slides.map((slide, index) => (
            <button
              type="button"
              key={slide.id}
              onClick={() => setActiveSlide(index)}
                className="flex h-10 w-8 items-center justify-center bg-slate-950/60 first:rounded-l-xl last:rounded-r-xl focus-visible:outline-white"
              aria-label={`Slide ${index + 1}`}
                aria-pressed={index === activeSlide}
              >
                <span className={`h-2 rounded-full transition-all ${index === activeSlide ? "w-6 bg-white" : "w-2 bg-white/70"}`} />
              </button>
          ))}
        </div>
      )}
    </div>
  );
}
