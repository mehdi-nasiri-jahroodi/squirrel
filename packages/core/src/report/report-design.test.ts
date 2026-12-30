import { expect, test } from "bun:test";
import type { ExpenseEntry, IncomeEntry } from "../month/month-summary";
import { summarizeReport } from "./report";
import { findReportPeriod } from "./report-period";

// The invented table of docs/design/html/report-6-months-web.html, in whole euros.
const MONTHS = ["2027-07", "2027-08", "2027-09", "2027-10", "2027-11", "2027-12"];
const DRAWN = [
  { id: "rent", months: [950, 950, 950, 950, 950, 950], total: 5700, average: 950, share: 40 },
  { id: "groceries", months: [544, 613, 534, 649, 574, 264], total: 3178, average: 583, share: 22 },
  { id: "car", months: [390, 374, 327, 392, 455, 299], total: 2237, average: 388, share: 16 },
  { id: "shopping", months: [208, 274, 133, 120, 217, 76], total: 1028, average: 190, share: 7 },
  { id: "childcare", months: [120, 120, 120, 120, 120, 120], total: 720, average: 120, share: 5 },
  { id: "dining", months: [82, 140, 161, 78, 142, 38], total: 641, average: 121, share: 4 },
  { id: "utilities", months: [55, 55, 55, 55, 55, 55], total: 330, average: 55, share: 2 },
  { id: "insurance", months: [45, 45, 45, 45, 45, 45], total: 270, average: 45, share: 2 },
  { id: "gifts", months: [25, null, 40, null, 35, 90], total: 190, average: 20, share: 1 },
];
const FIXED = ["rent", "childcare", "utilities", "insurance"];

const expenses: ExpenseEntry[] = DRAWN.flatMap(({ id, months }) =>
  months.flatMap((euros, index) =>
    euros === null
      ? []
      : [
          {
            date: `${MONTHS[index]}-05`,
            amountMinor: euros * 100,
            currency: "EUR" as const,
            categoryId: id,
            isFixedCost: FIXED.includes(id),
          },
        ],
  ),
);
const incomes: IncomeEntry[] = MONTHS.map((month) => ({
  month,
  amountMinor: 300000,
  currency: "EUR",
}));

const today = "2027-12-15";
const report = summarizeReport({
  period: findReportPeriod("last_6_months", today, 1),
  today,
  startDay: 1,
  currency: "EUR",
  incomes,
  expenses,
});

function toEuros(amountMinor: number | null | undefined) {
  return typeof amountMinor === "number" ? Math.round(amountMinor / 100) : amountMinor;
}

test("the figures at the top match the drawing", () => {
  expect(toEuros(report.totalSpentMinor)).toBe(14294);
  expect(toEuros(report.averageMinor)).toBe(2471);
  expect(report.averageUnit).toBe("month");
  expect(report.highest?.firstMonth).toBe("2027-11");
  expect(toEuros(report.highest?.totalSpentMinor)).toBe(2593);
  // December is lower with 1,937, but it is still running.
  expect(report.lowest?.firstMonth).toBe("2027-09");
  expect(toEuros(report.lowest?.totalSpentMinor)).toBe(2365);
  expect(toEuros(report.leftMinor)).toBe(3706);
});

test("the columns match the drawing", () => {
  expect(report.columns.map((column) => toEuros(column.totalSpentMinor))).toEqual([
    2419, 2571, 2365, 2409, 2593, 1937,
  ]);
  expect(report.columns.map((column) => column.completeness)).toEqual([
    "complete",
    "complete",
    "complete",
    "complete",
    "complete",
    "not_finished",
  ]);
  expect(toEuros(report.columns.at(0)?.fixedCostsMinor)).toBe(1170);
  expect(toEuros(report.columns.at(0)?.everydayCostsMinor)).toBe(1249);
});

test("the rows match the drawing, from the highest total to the lowest", () => {
  const rows = report.categories.map((category) => ({
    id: category.categoryId,
    months: category.amountsMinor.map(toEuros),
    total: toEuros(category.totalSpentMinor),
    average: toEuros(category.averageMinor),
    share: Math.round((category.share ?? 0) * 100),
  }));

  expect(rows).toEqual(DRAWN);
});
