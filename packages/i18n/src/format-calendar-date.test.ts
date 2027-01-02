import { expect, test } from "bun:test";
import { formatCalendarDate, formatMonth } from "./format-calendar-date";

test.each([
  ["en", "Friday 15 January"],
  ["de", "Freitag, 15. Januar"],
])("a calendar date in %s is shown as %s", (locale, text) => {
  expect(formatCalendarDate("2027-01-15", locale)).toBe(text);
});

test("29 February is shown in a leap year", () => {
  expect(formatCalendarDate("2028-02-29", "en")).toBe("Tuesday 29 February");
});

test.each([
  ["long", "January 2027"],
  ["short", "Jan 2027"],
  ["name", "January"],
] as const)("a month in its %s form is shown as %s", (parts, text) => {
  expect(formatMonth("2027-01", "en", parts)).toBe(text);
});
