import type { BudgetMonth, CalendarDate } from "@squirrel/schemas";
import { dateLocale } from "./date-locale";

// A calendar date has no time zone. Read and shown in UTC, it is the same day on every device.
const timeZone = "UTC";

const DATE_PARTS = {
  // "Friday 15 January". Without the year, which stands above the list.
  long: { weekday: "long", day: "numeric", month: "long" },
  // "15 January"
  date: { day: "numeric", month: "long" },
  // "15 January 2027"
  date_with_year: { day: "numeric", month: "long", year: "numeric" },
  // "15 Jan"
  short: { day: "numeric", month: "short" },
  // "15 Jan 2026"
  short_with_year: { day: "numeric", month: "short", year: "numeric" },
  // "15"
  day: { day: "numeric" },
  // "Fri"
  weekday: { weekday: "short" },
} as const;

export function formatCalendarDate(
  date: CalendarDate,
  locale: string,
  parts: keyof typeof DATE_PARTS = "long",
) {
  return new Intl.DateTimeFormat(dateLocale(locale), { ...DATE_PARTS[parts], timeZone }).format(
    new Date(`${date}T00:00Z`),
  );
}

// "15 Jan", and "15 Jan 2026" when the year is not the one of today.
export const formatShortDate = (date: CalendarDate, today: CalendarDate, locale: string) =>
  formatCalendarDate(
    date,
    locale,
    date.slice(0, 4) === today.slice(0, 4) ? "short" : "short_with_year",
  );

const MONTH_PARTS = {
  // "January 2027"
  long: { month: "long", year: "numeric" },
  // "Jan 2027"
  short: { month: "short", year: "numeric" },
  // "January"
  name: { month: "long" },
  // "Jan"
  short_name: { month: "short" },
  // "2027"
  year: { year: "numeric" },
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
