import { CermatIcon } from "@/components/dashboard/CermatIcon";
import {
  CERMAT_MODE_LABELS,
  type CermatMode,
} from "@/types/cermat";
import { cn } from "@/utils/cn";

const PREVIEW_DATA = {
  IMAGE: {
    baseSet: ["pesawat", "mobil", "kapal", "bus", "kereta-api"],
    sequence: ["pesawat", "mobil", "bus", "kereta-api"],
    highlightIndex: 2,
  },
  LETTER: {
    baseSet: ["B", "D", "F", "H", "J"],
    sequence: ["B", "D", "H", "J"],
    highlightIndex: 2,
  },
  NUMBER: {
    baseSet: ["1", "3", "5", "7", "9"],
    sequence: ["1", "3", "7", "9"],
    highlightIndex: 2,
  },
} as const;

const MODE_ACCENT: Record<
  CermatMode,
  { badge: string; ring: string; prompt: string; highlight: string }
> = {
  IMAGE: {
    badge: "bg-brand-600",
    ring: "ring-brand-100",
    prompt: "text-brand-700",
    highlight: "border-brand-600 bg-brand-600",
  },
  LETTER: {
    badge: "bg-violet-600",
    ring: "ring-violet-100",
    prompt: "text-violet-700",
    highlight: "border-violet-600 bg-violet-600",
  },
  NUMBER: {
    badge: "bg-emerald-600",
    ring: "ring-emerald-100",
    prompt: "text-emerald-700",
    highlight: "border-emerald-600 bg-emerald-600",
  },
};

type CermatModePreviewProps = {
  mode: CermatMode;
  className?: string;
};

export function CermatModePreview({ mode, className }: CermatModePreviewProps) {
  const data = PREVIEW_DATA[mode];
  const accent = MODE_ACCENT[mode];
  const isImage = mode === "IMAGE";
  const labels = data.baseSet.map((_, index) =>
    String.fromCharCode(65 + index),
  );
  const gridClass = data.baseSet.length >= 6 ? "grid-cols-6" : "grid-cols-5";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-4 shadow-none ring-1 ring-slate-200",
        accent.ring,
        className,
      )}
      aria-hidden
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white",
            accent.badge,
          )}
        >
          {CERMAT_MODE_LABELS[mode]}
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
          Contoh Soal
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-300 bg-slate-50 shadow-none">
        <div className="border-b border-slate-200 bg-slate-200/70 px-2 py-1.5 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">
            Kunci Referensi
          </p>
        </div>
        <div className={cn("grid divide-x divide-slate-100", gridClass)}>
          {data.baseSet.map((token, index) => (
            <div
              key={`${token}-${index}`}
              className={cn(
                "flex flex-col items-center gap-1.5 py-2.5",
                index % 2 === 0 ? "bg-slate-50" : "bg-slate-100",
              )}
            >
              {isImage ? (
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white p-1">
                  <CermatIcon
                    name={token}
                    strokeWidth={3}
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-base font-bold text-slate-900">
                  {token}
                </span>
              )}
              <span className="flex h-5 w-5 items-center justify-center rounded bg-slate-800 text-[10px] font-bold text-white">
                {labels[index]}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-slate-300 bg-slate-50 px-3 py-3">
        <p className="mb-2 text-center text-[11px] leading-snug text-slate-700">
          Pilih yang{" "}
          <span className={cn("font-semibold", accent.prompt)}>
            tidak muncul
          </span>
        </p>
        <div className="flex items-center justify-center gap-2">
          {data.sequence.map((token, idx) =>
            isImage ? (
              <div
                key={`${token}-${idx}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white p-1"
              >
                <CermatIcon
                  name={token}
                  strokeWidth={3}
                  className="h-full w-full"
                />
              </div>
            ) : (
              <span
                key={`${token}-${idx}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-900"
              >
                {token}
              </span>
            ),
          )}
        </div>
      </div>

      <div className={cn("mt-3 grid gap-1.5", gridClass)}>
        {labels.map((label, index) => (
          <span
            key={label}
            className={cn(
              "flex min-h-8 items-center justify-center rounded-lg border text-xs font-bold",
              index === data.highlightIndex
                ? cn("text-white shadow-sm", accent.highlight)
                : "border-slate-300 bg-white text-slate-800",
            )}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export { MODE_ACCENT as CERMAT_MODE_ACCENT };
