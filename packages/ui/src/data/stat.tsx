import type { ReactNode } from "react";

export type StatProps = { label: string; children: ReactNode };

export function Stat({ label, children }: StatProps) {
  return (
    <div className="grid content-start gap-0.5">
      <p className="muted text-sm">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{children}</p>
    </div>
  );
}
