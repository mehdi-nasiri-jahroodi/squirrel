import type { ReactNode } from "react";

type SectionProps = { title: string; note?: string; children: ReactNode };

export function Section({ title, note, children }: SectionProps) {
  return (
    <section className="grid gap-4">
      <div className="grid gap-1">
        <h2 className="text-2xl font-bold">{title}</h2>
        {note && <p className="text-sm text-text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}
