import type { ReactNode } from "react";

export type SectionHeaderProps = {
  title: string;
  // 3 for a part of a part, such as one day in the expenses.
  level?: 2 | 3;
  // A total or a short note at the end of the line.
  value?: ReactNode;
  // A text button at the end of the line, such as "See all".
  action?: ReactNode;
};

export function SectionHeader({ title, level = 2, value, action }: SectionHeaderProps) {
  const Heading = level === 2 ? "h2" : "h3";
  const size = level === 2 ? "text-xl" : "text-lg";

  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <Heading className={`min-w-0 font-bold wrap-break-word ${size}`}>{title}</Heading>
      {value !== undefined && <span className="text-end text-sm muted">{value}</span>}
      {action && <span className="-me-3">{action}</span>}
    </div>
  );
}
