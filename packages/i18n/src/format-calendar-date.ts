import type { BudgetMonth, CalendarDate } from "@squirrel/schemas";
import { dateLocale } from "./date-locale";

// A calendar date has no time zone. Read and shown in UTC, it is the same day on every device.
const timeZone = "UTC";

// "Friday 15 January". Without the year, which stands above the list.
export function formatCalendarDate(date: CalendarDate, locale: string) {
  return new Intl.DateTimeFormat(dateLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(new Date(`${date}T00:00Z`));
}

const MONTH_PARTS = {
  // "January 2027"
  long: { month: "long", year: "numeric" },
  // "Jan 2027"
  short: { month: "short", year: "numeric" },
  // "January"
  name: { month: "long" },
} as const;

export function formatMonth(
  month: BudgetMonth,
  locale: string,
  parts: keyof typeof MONTH_PARTS = "long",
) {
  return new Intl.DateTimeFormat(dateLocale(locale), { ...MONTH_PARTS[parts], timeZone }).format(
    new Date(`${month}-01T00:00Z`),
  );
}
