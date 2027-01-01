import { expect, test } from "bun:test";
import {
  budgetMonthSchema,
  calendarDateSchema,
  monthStartDaySchema,
  periodSchema,
} from "./calendar";

test.each([
  { day: 0, accepted: false },
  { day: 1, accepted: true },
  { day: 31, accepted: true },
  { day: 32, accepted: false },
  { day: 1.5, accepted: false },
])("start day $day is accepted: $accepted", ({ day, accepted }) => {
  expect(monthStartDaySchema.safeParse(day).success).toBe(accepted);
});

test.each([
  { month: "2027-00", accepted: false },
  { month: "2027-01", accepted: true },
  { month: "2027-12", accepted: true },
  { month: "2027-13", accepted: false },
  { month: "1999-12", accepted: false },
  { month: "2099-12", accepted: true },
  { month: "2100-01", accepted: false },
  { month: "2027-1", accepted: false },
  { month: "2027-01-01", accepted: false },
])("budget month $month is accepted: $accepted", ({ month, accepted }) => {
  expect(budgetMonthSchema.safeParse(month).success).toBe(accepted);
});

test.each([
  { date: "2028-02-29", accepted: true },
  { date: "2027-02-29", accepted: false },
  { date: "0207-01-10", accepted: false },
  { date: "1999-12-31", accepted: false },
  { date: "2000-01-01", accepted: true },
  { date: "2099-12-31", accepted: true },
  { date: "2100-01-01", accepted: false },
  { date: "2027-01-31T23:30Z", accepted: false },
])("calendar date $date is accepted: $accepted", ({ date, accepted }) => {
  expect(calendarDateSchema.safeParse(date).success).toBe(accepted);
});

test.each([
  { name: "one day", start: "2027-01-15", end: "2027-01-15", accepted: true },
  { name: "a leap year", start: "2028-01-01", end: "2028-12-31", accepted: true },
  { name: "one day more", start: "2028-01-01", end: "2029-01-01", accepted: false },
  { name: "an end before the start", start: "2027-01-15", end: "2027-01-14", accepted: false },
  { name: "a day that does not exist", start: "2027-02-01", end: "2027-02-29", accepted: false },
])("a period of $name is accepted: $accepted", ({ start, end, accepted }) => {
  expect(periodSchema.safeParse({ start, end }).success).toBe(accepted);
});
