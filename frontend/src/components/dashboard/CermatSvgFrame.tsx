import type { ReactNode } from 'react';

export function Frame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

/** Rambu larangan: lingkaran + garis diagonal */
export function NoSign({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Frame className={className}>
      <circle cx="32" cy="32" r="23" stroke="currentColor" strokeWidth={2.5} fill="none" />
      <line x1="14" y1="50" x2="50" y2="14" stroke="currentColor" strokeWidth={2.5} />
      {children}
    </Frame>
  );
}
