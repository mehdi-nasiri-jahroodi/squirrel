import type { CalendarDate } from "@squirrel/schemas";

// The only place that handles time zones. Everything else receives a calendar date.
export function calendarDateIn(moment: Date, timeZone: string): CalendarDate {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(moment);
  const find = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${find("year")}-${find("month")}-${find("day")}`;
}
