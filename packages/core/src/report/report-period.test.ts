import { expect, test } from "bun:test";
import { findReportPeriod, listBudgetMonths, type ReportChoice } from "./report-period";

test.each<{ choice: ReportChoice; start: string }>([
  { choice: "this_month", start: "2028-02-01" },
  { choice: "last_3_months", start: "2027-12-01" },
  { choice: "last_6_months", start: "2027-09-01" },
  { choice: "last_12_months", start: "2027-03-01" },
  { choice: "this_year", start: "2028-01-01" },
])("$choice on 10 February 2028 starts on $start", ({ choice, start }) => {
  expect(findReportPeriod(choice, "2028-02-10", 1)).toEqual({ start, end: "2028-02-29" });
});

test("ready-made periods follow the start day of the household", () => {
  // From 25 December on it is already January, so the new year has begun.
  expect(findReportPeriod("this_year", "2027-12-28", 25)).toEqual({
    start: "2027-12-25",
    end: "2028-01-24",
  });
});

test("a period lists every month it touches, across the turn of the year", () => {
  const period = { start: "2027-11-30", end: "2028-02-01" };

  expect(listBudgetMonths(period, 1)).toEqual(["2027-11", "2027-12", "2028-01", "2028-02"]);
  expect(listBudgetMonths(period, 25)).toEqual(["2027-12", "2028-01", "2028-02"]);
});

test("the last month follows the start day too", () => {
  const period = { start: "2027-01-05", end: "2027-01-28" };

  expect(listBudgetMonths(period, 25)).toEqual(["2027-01", "2027-02"]);
});

test("the last month a date can have is listed", () => {
  const period = { start: "2099-11-01", end: "2099-12-31" };

  expect(listBudgetMonths(period, 1)).toEqual(["2099-11", "2099-12"]);
  expect(listBudgetMonths(period, 25)).toEqual(["2099-11", "2099-12", "2100-01"]);
});
