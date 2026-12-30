import { expect, test } from "bun:test";
import { calendarDateIn } from "./calendar-date";

test.each([
  [
    "late evening in UTC is the next day in Berlin",
    "2027-01-31T23:30Z",
    "Europe/Berlin",
    "2027-02-01",
  ],
  ["the same moment is still the old day in UTC", "2027-01-31T23:30Z", "UTC", "2027-01-31"],
  [
    "early morning in UTC is the day before in New York",
    "2027-02-01T04:30Z",
    "America/New_York",
    "2027-01-31",
  ],
  ["the last minute before summer time", "2027-03-27T22:59Z", "Europe/Berlin", "2027-03-27"],
  [
    "the first minute of the day summer time starts",
    "2027-03-27T23:00Z",
    "Europe/Berlin",
    "2027-03-28",
  ],
  [
    "the last minute of the day summer time starts",
    "2027-03-28T21:59Z",
    "Europe/Berlin",
    "2027-03-28",
  ],
  ["the first minute after that day", "2027-03-28T22:00Z", "Europe/Berlin", "2027-03-29"],
  [
    "the first minute of the day summer time ends",
    "2027-10-30T22:00Z",
    "Europe/Berlin",
    "2027-10-31",
  ],
  [
    "the last minute of the day summer time ends",
    "2027-10-31T22:59Z",
    "Europe/Berlin",
    "2027-10-31",
  ],
])("%s", (_name, moment, timeZone, date) => {
  expect(calendarDateIn(new Date(moment), timeZone)).toBe(date);
});
