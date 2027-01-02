import { expect, test } from "bun:test";
import { formatCalendarDate, formatMonth, formatShortDate } from "./format-calendar-date";

test.each([
  ["en", "Friday 15 January"],
  ["de", "Freitag, 15. Januar"],
])("a calendar date in %s is shown as %s", (locale, text) => {
  expect(formatCalendarDate("2027-01-15", locale)).toBe(text);
});

test("a short date names the year only when it is another one", () => {
  expect(formatShortDate("2027-01-15", "2027-12-31", "en")).toBe("15 Jan");
  expect(formatShortDate("2026-12-31", "2027-01-01", "en")).toBe("31 Dec 2026");
});

test("29 February is shown in a leap year", () => {
  expect(formatCalendarDate("2028-02-29", "en")).toBe("Tuesday 29 February");
});

test.each([
  ["long", "January 2027"],
  ["short", "Jan 2027"],
  ["name", "January"],
  ["short_name", "Jan"],
  ["year", "2027"],
] as const)("a month in its %s form is shown as %s", (parts, text) => {
  expect(formatMonth("2027-01", "en", parts)).toBe(text);
});

test.each([
  ["long", "Friday 15 January"],
  ["date", "15 January"],
  ["date_with_year", "15 January 2027"],
  ["short", "15 Jan"],
  ["short_with_year", "15 Jan 2027"],
  ["day", "15"],
  ["weekday", "Fri"],
] as const)("a calendar date in its %s form is shown as %s", (parts, text) => {
  expect(formatCalendarDate("2027-01-15", "en", parts)).toBe(text);
});
