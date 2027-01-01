// "23 January", on the calendar of this device. Without the year, so only for a day that is near.
export function formatDay(time: Date, locale: string) {
  // Plain "en" is American and puts the month first. Our English texts do not.
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, {
    day: "numeric",
    month: "long",
  }).format(time);
}
