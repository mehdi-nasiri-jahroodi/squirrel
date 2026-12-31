const STATUS_CLASSES = {
  normal: "bg-brand-text",
  warning: "bg-status-warning",
  over: "bg-status-over",
};

export type ProgressBarProps = {
  // What is measured, such as "Groceries".
  label: string;
  // The same in words, such as "€420 of €600", for screen readers.
  valueText: string;
  // From 0 to 1. More than 1 fills the bar, less than 0 leaves it empty.
  value: number;
  status?: keyof typeof STATUS_CLASSES;
  // A small line across the bar, from 0 to 1, such as how much of the month has passed.
  mark?: number | undefined;
};

function toPercent(share: number) {
  // "|| 0", because 0 of a budget of 0 is not a number.
  return Math.min(Math.max(share || 0, 0), 1) * 100;
}

export function ProgressBar({
  label,
  valueText,
  value,
  status = "normal",
  mark,
}: ProgressBarProps) {
  const percent = toPercent(value);

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={valueText}
      className="relative h-2 rounded-full bg-track"
    >
      {percent > 0 && (
        <div
          // A very small amount stays visible.
          className={`h-full min-w-1.5 rounded-full transition-[width] ${STATUS_CLASSES[status]}`}
          style={{ width: `${percent}%` }}
        />
      )}
      {mark !== undefined && (
        <div
          className="absolute -top-0.75 h-3.5 w-0.75 rounded-full bg-text ring-1 ring-page"
          // Minus its own width, so it never leaves the bar at the end.
          style={{ insetInlineStart: `calc((100% - 3px) * ${toPercent(mark) / 100})` }}
        />
      )}
    </div>
  );
}
