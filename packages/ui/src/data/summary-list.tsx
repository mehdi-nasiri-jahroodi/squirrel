import type { ReactNode } from "react";

export type SummaryRow = {
  label: string;
  value: ReactNode;
  // The result of the rows above it.
  isTotal?: boolean;
};

export type SummaryListProps = { rows: readonly SummaryRow[] };

// The lines take the text color, so they are also visible on a colored card.
export function SummaryList({ rows }: SummaryListProps) {
  return (
    <dl>
      {rows.map(({ label, value, isTotal = false }) => (
        <div
          key={label}
          className={`flex justify-between gap-4 border-current/15 py-2.5 not-first:border-t ${isTotal ? "font-bold" : ""}`}
        >
          <dt className="min-w-0 wrap-break-word">{label}</dt>
          <dd className="min-w-0 text-end wrap-anywhere tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
