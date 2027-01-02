import { dateLocale } from "./date-locale";

// "23 January", on the calendar of this device. Without the year, so only for a day that is near.
export function formatDay(time: Date, locale: string) {
  return new Intl.DateTimeFormat(dateLocale(locale), { day: "numeric", month: "long" }).format(
    time,
  );
}
