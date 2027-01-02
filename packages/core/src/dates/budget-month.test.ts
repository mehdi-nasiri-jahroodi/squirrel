import { expect, test } from "bun:test";
import { budgetMonthOf, budgetMonthPeriod, countDays, shiftDay } from "./budget-month";

test.each([
  [1, "2027-01-31", "2027-01", "2027-01-01", "2027-01-31"],
  [10, "2027-02-09", "2027-01", "2027-01-10", "2027-02-09"],
  [15, "2027-01-15", "2027-01", "2027-01-15", "2027-02-14"],
  [16, "2027-01-16", "2027-02", "2027-01-16", "2027-02-15"],
  [25, "2027-01-25", "2027-02", "2027-01-25", "2027-02-24"],
  [31, "2027-02-28", "2027-03", "2027-02-28", "2027-03-30"],
  [31, "2028-02-28", "2028-02", "2028-01-31", "2028-02-28"],
  [25, "2027-12-25", "2028-01", "2027-12-25", "2028-01-24"],
])("with start day %p, %s belongs to %s", (startDay, date, month, start, end) => {
  expect(budgetMonthOf(date, startDay)).toBe(month);
  expect(budgetMonthPeriod(month, startDay)).toEqual({ start, end });
});

function listDays(first: string, last: string) {
  const days: string[] = [];
  for (let day = new Date(first); day <= new Date(last); day.setUTCDate(day.getUTCDate() + 1)) {
    days.push(day.toISOString().slice(0, 10));
  }
  return days;
}

// 2027 is a normal year, 2028 a leap year.
test("every day belongs to exactly one budget month, for every start day", () => {
  const days = listDays("2027-01-01", "2028-12-31");
  expect(days).toHaveLength(365 + 366);

  for (let startDay = 1; startDay <= 31; startDay++) {
    let previousMonth = "";
    let previousEnd = "";
    for (const day of days) {
      const month = budgetMonthOf(day, startDay);
      const { start, end } = budgetMonthPeriod(month, startDay);
      expect(start <= day && day <= end).toBe(true);

      if (previousMonth && month !== previousMonth) {
        expect(month > previousMonth).toBe(true);
        expect(day).toBe(start);
        expect(listDays(previousEnd, start)).toHaveLength(2);
      }
      previousMonth = month;
      previousEnd = end;
    }
  }
});

test.each([
  { start: "2027-01-01", end: "2027-01-01", days: 1 },
  { start: "2027-01-25", end: "2027-02-24", days: 31 },
  { start: "2028-02-01", end: "2028-02-29", days: 29 },
  { start: "2027-03-01", end: "2027-03-31", days: 31 },
])("$start to $end has $days days", ({ start, end, days }) => {
  expect(countDays({ start, end })).toBe(days);
});

test.each([
  ["2027-01-31", 1, "2027-02-01"],
  ["2027-01-01", -1, "2026-12-31"],
  ["2028-02-28", 1, "2028-02-29"],
  ["2027-03-01", -1, "2027-02-28"],
])("%s moved by %p days is %s", (date, count, moved) => {
  expect(shiftDay(date, count)).toBe(moved);
});
