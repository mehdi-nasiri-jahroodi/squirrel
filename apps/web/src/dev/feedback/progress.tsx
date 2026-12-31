import { Card, ProgressBar, WavyBar, type WavyBarProps } from "@squirrel/ui";

const DAYS_IN_MONTH = 31;

// Each on another day, to show the mark in several places. In the app, all share the same day.
const BUDGETS = [
  { name: "Car", text: "€138 of €120", value: 1.15, day: 27, status: "over" },
  { name: "Groceries", text: "€420 of €600", value: 0.7, day: 16, status: "warning" },
  { name: "Dining out", text: "€60 of €150", value: 0.4, day: 22, status: "normal" },
  { name: "Gifts", text: "€0.10 of €30", value: 0.003, day: 5, status: "normal" },
  { name: "Pets", text: "€0 of €40", value: 0, day: 31, status: "normal" },
] as const;

export function ProgressBars() {
  return (
    <div className="grid gap-5 md:grid-cols-2 md:gap-x-10">
      {BUDGETS.map(({ name, text, value, day, status }) => (
        <div key={name} className="grid gap-2.5">
          <div className="flex justify-between gap-4">
            <span>
              <b>{name}</b> <span className="text-sm text-text-muted">Day {day}</span>
            </span>
            {text}
          </div>
          <ProgressBar
            label={name}
            valueText={text}
            value={value}
            status={status}
            mark={day / DAYS_IN_MONTH}
          />
        </div>
      ))}
      <div className="grid gap-2.5">
        <span className="font-bold">Without a budget, so without a mark</span>
        <ProgressBar label="Shopping" valueText="€90" value={0.21} />
      </div>
    </div>
  );
}

const MONTHS: { name: string; parts: WavyBarProps["parts"] }[] = [
  {
    name: "Very little spent",
    parts: [
      { value: 60, color: "strong" },
      { value: 2440, color: "faint" },
      { value: 500, color: "accent" },
    ],
  },
  {
    name: "Middle of the month",
    parts: [
      { value: 1958, color: "strong" },
      { value: 542, color: "faint" },
      { value: 500, color: "accent" },
    ],
  },
  {
    name: "€10 of savings used",
    parts: [
      { value: 2500, color: "strong" },
      { value: 10, color: "warning" },
      { value: 490, color: "accent" },
    ],
  },
  {
    name: "€480 of savings used",
    parts: [
      { value: 2500, color: "strong" },
      { value: 480, color: "warning" },
      { value: 20, color: "accent" },
    ],
  },
  { name: "Everything spent", parts: [{ value: 3000, color: "strong" }] },
  { name: "Nothing entered yet", parts: [{ value: 0, color: "strong" }] },
];

export function WavyBars() {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {MONTHS.map(({ name, parts }) => (
        <Card key={name} variant="brand">
          <div className="grid gap-4">
            <span>{name}</span>
            <WavyBar label={name} parts={parts} />
          </div>
        </Card>
      ))}
    </div>
  );
}
