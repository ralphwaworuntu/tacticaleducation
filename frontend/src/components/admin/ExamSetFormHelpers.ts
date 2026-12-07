import { useEffect } from "react";

export const formSelectClassName =
  "h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 shadow-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

export function slugifyExamSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function useAutoSlug(
  name: string | undefined,
  manuallyEdited: boolean,
  setSlug: (value: string) => void,
) {
  useEffect(() => {
    if (!manuallyEdited && name?.trim()) {
      setSlug(slugifyExamSlug(name));
    }
  }, [name, manuallyEdited, setSlug]);
}
