import { expect, test } from "bun:test";
import type { ExpenseEntry, IncomeEntry } from "../month/month-summary";
import { type ReportInput, summarizeReport } from "./report";

function buildExpense(date: string, amountMinor: number, categoryId = "groceries"): ExpenseEntry {
  return { date, amountMinor, currency: "EUR", categoryId, isFixedCost: false };
}

function buildIncome(month: string, amountMinor: number): IncomeEntry {
  return { month, amountMinor, currency: "EUR" };
}

function report(start: string, end: string, changes: Partial<ReportInput> = {}) {
  return summarizeReport({
    period: { start, end },
    today: "2031-01-01",
    startDay: 1,
    currency: "EUR",
    incomes: [],
    expenses: [],
    ...changes,
  });
}

test("six months can cross into a new year", () => {
  const result = report("2027-11-01", "2028-04-30", {
    expenses: [
      buildExpense("2027-10-31", 1),
      buildExpense("2027-11-01", 100),
      buildExpense("2027-12-31", 200),
      buildExpense("2028-01-01", 300),
      buildExpense("2028-04-30", 400),
      buildExpense("2028-05-01", 1),
    ],
  });

  expect(result.columnUnit).toBe("month");
  expect(result.columns.map((column) => column.firstMonth)).toEqual([
    "2027-11",
    "2027-12",
    "2028-01",
    "2028-02",
    "2028-03",
    "2028-04",
  ]);
  expect(result.totalSpentMinor).toBe(1000);
});

test("a year with a missing month leaves it out of the average and the lowest month", () => {
  const months = ["01", "02", "03", "04", "05", "06", "08", "09", "10", "11", "12"];
  const result = report("2027-01-01", "2027-12-31", {
    expenses: months.map((month, index) => buildExpense(`2027-${month}-15`, 1000 + index)),
  });

  expect(result.columns).toHaveLength(12);
  expect(result.columns.at(6)).toMatchObject({ firstMonth: "2027-07", isEmpty: true });
  expect(result.categories.at(0)?.amountsMinor.at(6)).toBeNull();
  expect(result.averageMinor).toBe(1005);
  expect(result.lowest?.firstMonth).toBe("2027-01");
  expect(result.highest?.firstMonth).toBe("2027-12");
});

test("a month whose refunds cancel its expenses is not empty", () => {
  const result = report("2027-01-01", "2027-02-28", {
    expenses: [
      buildExpense("2027-01-05", 5000),
      buildExpense("2027-02-05", 5000),
      buildExpense("2027-02-20", -5000),
    ],
  });

  expect(result.columns.at(1)).toMatchObject({ isEmpty: false, totalSpentMinor: 0 });
  expect(result.lowest?.firstMonth).toBe("2027-02");
  expect(result.averageMinor).toBe(2500);
});

test("on a tie the earlier month is the highest and the lowest", () => {
  const result = report("2027-01-01", "2027-03-31", {
    expenses: ["01", "02", "03"].map((month) => buildExpense(`2027-${month}-05`, 1000)),
  });

  expect(result.highest?.firstMonth).toBe("2027-01");
  expect(result.lowest?.firstMonth).toBe("2027-01");
});

test("a custom period that cuts through months counts them in the total only", () => {
  const result = report("2027-10-10", "2027-12-20", {
    incomes: ["2027-10", "2027-11", "2027-12"].map((month) => buildIncome(month, 300000)),
    expenses: [
      buildExpense("2027-10-09", 1),
      buildExpense("2027-10-10", 9000),
      buildExpense("2027-11-15", 5000),
      buildExpense("2027-12-20", 2000),
      buildExpense("2027-12-21", 1),
    ],
  });

  expect(result.columns.map((column) => column.completeness)).toEqual([
    "partly_included",
    "complete",
    "partly_included",
  ]);
  expect(result.totalSpentMinor).toBe(16000);
  expect(result.averageMinor).toBe(5000);
  expect(result.highest?.firstMonth).toBe("2027-11");
  expect(result.lowest?.firstMonth).toBe("2027-11");
  expect(result.leftMinor).toBeNull();
});

test.each([
  { start: "2027-01-01", end: "2027-02-27" },
  { start: "2027-01-02", end: "2027-02-28" },
])("$start to $end cuts through one month, so nothing is given as left", ({ start, end }) => {
  const incomes = [buildIncome("2027-01", 1000), buildIncome("2027-02", 1000)];

  expect(report(start, end, { incomes }).leftMinor).toBeNull();
});

test("a custom period inside months has no average, highest or lowest", () => {
  const result = report("2027-10-10", "2027-11-20", {
    expenses: [buildExpense("2027-10-20", 3000)],
  });

  expect(result.totalSpentMinor).toBe(3000);
  expect(result.averageMinor).toBeNull();
  expect(result.categories.at(0)?.averageMinor).toBeNull();
  expect(result.highest).toBeNull();
  expect(result.lowest).toBeNull();
});

test("whole months follow the start day of the household", () => {
  const changes = { startDay: 25, incomes: [buildIncome("2027-02", 300000)] };
  const expenses = [buildExpense("2027-01-25", 1000), buildExpense("2027-02-24", 2000)];

  const whole = report("2027-01-25", "2027-02-24", { ...changes, expenses });
  expect(whole.columns).toHaveLength(1);
  expect(whole.columns.at(0)).toMatchObject({ firstMonth: "2027-02", completeness: "complete" });
  expect(whole.leftMinor).toBe(297000);

  const calendarMonth = report("2027-02-01", "2027-02-28", { ...changes, expenses });
  expect(calendarMonth.leftMinor).toBeNull();
});

test("the month of today is not finished, also on its last day", () => {
  const input = { expenses: [buildExpense("2027-01-05", 1000)] };

  const lastDay = report("2027-01-01", "2027-01-31", { ...input, today: "2027-01-31" });
  expect(lastDay.columns.at(0)?.completeness).toBe("not_finished");
  expect(lastDay.averageMinor).toBeNull();

  const dayAfter = report("2027-01-01", "2027-01-31", { ...input, today: "2027-02-01" });
  expect(dayAfter.averageMinor).toBe(1000);
});

test("twelve months have a column each, thirteen are shown by year", () => {
  expect(report("2027-01-01", "2027-12-31").columnUnit).toBe("month");
  expect(report("2027-01-01", "2028-01-31").columnUnit).toBe("year");
});

test("three whole years have a column and an average a year", () => {
  const result = report("2027-01-01", "2029-12-31", {
    incomes: [buildIncome("2028-06", 10000)],
    expenses: [
      buildExpense("2027-03-01", 1000),
      buildExpense("2027-09-01", 1000),
      buildExpense("2028-03-01", 3000),
      buildExpense("2029-03-01", 4000, "car"),
    ],
  });

  expect(result.columns.map((column) => column.totalSpentMinor)).toEqual([2000, 3000, 4000]);
  expect(result.averageUnit).toBe("year");
  expect(result.averageMinor).toBe(3000);
  expect(result.highest?.firstMonth).toBe("2029-01");
  expect(result.lowest?.firstMonth).toBe("2027-01");
  expect(result.leftMinor).toBe(1000);
  expect(result.categories.at(0)).toMatchObject({
    categoryId: "groceries",
    amountsMinor: [2000, 3000, null],
    averageMinor: 1667,
  });
});

test("partly included years count in the total, but not in the average a year", () => {
  const result = report("2027-11-01", "2029-02-28", {
    expenses: [
      buildExpense("2027-11-05", 9000),
      buildExpense("2028-05-05", 6000),
      buildExpense("2029-02-05", 1000),
    ],
  });

  expect(result.columns).toMatchObject([
    { firstMonth: "2027-11", lastMonth: "2027-12", completeness: "partly_included" },
    { firstMonth: "2028-01", lastMonth: "2028-12", completeness: "complete" },
    { firstMonth: "2029-01", lastMonth: "2029-02", completeness: "partly_included" },
  ]);
  expect(result.totalSpentMinor).toBe(16000);
  expect(result.averageMinor).toBe(6000);
  expect(result.highest?.firstMonth).toBe("2028-01");
});

test("a long period without a whole year has an average a month", () => {
  const result = report("2027-07-01", "2028-08-31", {
    expenses: [buildExpense("2027-07-05", 1000), buildExpense("2028-08-05", 2000)],
  });

  expect(result.columnUnit).toBe("year");
  expect(result.averageUnit).toBe("month");
  expect(result.averageMinor).toBe(1500);
  expect(result.highest).toBeNull();
});

test("the running year is not finished", () => {
  const result = report("2027-01-01", "2028-12-31", {
    today: "2028-06-10",
    expenses: [buildExpense("2027-05-05", 5000), buildExpense("2028-05-05", 1000)],
  });

  expect(result.columns.at(1)?.completeness).toBe("not_finished");
  expect(result.averageMinor).toBe(5000);
  expect(result.lowest?.firstMonth).toBe("2027-01");
});

test("a category below zero has no share, and the others stay within 100%", () => {
  const result = report("2027-01-01", "2027-01-31", {
    expenses: [
      buildExpense("2027-01-05", 7500, "groceries"),
      buildExpense("2027-01-06", 2500, "car"),
      buildExpense("2027-01-07", -6000, "shopping"),
    ],
  });

  expect(result.totalSpentMinor).toBe(4000);
  expect(result.categories.map((category) => [category.categoryId, category.share])).toEqual([
    ["groceries", 0.75],
    ["car", 0.25],
    ["shopping", null],
  ]);
});

test("fixed and everyday costs of a category count together", () => {
  const result = report("2027-01-01", "2027-01-31", {
    expenses: [
      { ...buildExpense("2027-01-05", 25000, "car"), isFixedCost: true },
      buildExpense("2027-01-06", 4000, "car"),
    ],
  });

  expect(result.categories.at(0)?.totalSpentMinor).toBe(29000);
  expect(result.columns.at(0)).toMatchObject({ fixedCostsMinor: 25000, everydayCostsMinor: 4000 });
});

test("a period without expenses is empty, not an error", () => {
  const result = report("2027-01-01", "2027-02-28", { incomes: [buildIncome("2027-01", 1000)] });

  expect(result).toMatchObject({
    totalSpentMinor: 0,
    categories: [],
    averageMinor: null,
    highest: null,
    lowest: null,
    leftMinor: 1000,
  });
});

test("an expense in another currency is refused", () => {
  const dollars = { ...buildExpense("2027-01-05", 1000), currency: "USD" as const };

  expect(() => report("2027-01-01", "2027-01-31", { expenses: [dollars] })).toThrow();
});

test("an income in another currency is refused", () => {
  const incomes = [{ month: "2027-01", amountMinor: 1000, currency: "USD" as const }];

  expect(() => report("2027-01-01", "2027-01-31", { incomes })).toThrow();
});

test("whole years follow the start day of the household", () => {
  const result = report("2026-12-25", "2028-12-24", {
    startDay: 25,
    expenses: [buildExpense("2026-12-25", 1000), buildExpense("2028-12-24", 3000)],
  });

  expect(result.columns).toMatchObject([
    { firstMonth: "2027-01", completeness: "complete", totalSpentMinor: 1000 },
    { firstMonth: "2028-01", completeness: "complete", totalSpentMinor: 3000 },
  ]);
});

test("only income of the included months counts in what is left", () => {
  const months = ["2026-12", "2027-01", "2027-02", "2027-03"];
  const result = report("2027-01-01", "2027-02-28", {
    incomes: months.map((month) => buildIncome(month, 1000)),
  });

  expect(result.leftMinor).toBe(2000);
});

test("cut months do not count in the average a month of a long period", () => {
  const result = report("2027-07-10", "2028-08-20", {
    expenses: [
      buildExpense("2027-07-15", 9000),
      buildExpense("2027-08-15", 1000),
      buildExpense("2028-07-15", 2000),
      buildExpense("2028-08-15", 9000),
    ],
  });

  expect(result.averageUnit).toBe("month");
  expect(result.averageMinor).toBe(1500);
});

test("an average is rounded to the nearest minor unit", () => {
  const averageOfThree = (last: number) =>
    report("2027-01-01", "2027-03-31", {
      expenses: [
        buildExpense("2027-01-05", 1000),
        buildExpense("2027-02-05", 1000),
        buildExpense("2027-03-05", last),
      ],
    }).averageMinor;

  expect(averageOfThree(1001)).toBe(1000);
  expect(averageOfThree(1002)).toBe(1001);
});

test("when refunds cancel everything, no category has a share", () => {
  const result = report("2027-01-01", "2027-01-31", {
    expenses: [buildExpense("2027-01-05", 5000), buildExpense("2027-01-20", -5000)],
  });

  expect(result.categories).toMatchObject([{ totalSpentMinor: 0, share: null }]);
});
