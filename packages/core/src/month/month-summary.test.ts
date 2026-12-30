import { expect, test } from "bun:test";
import { type ExpenseEntry, summarizeMonth } from "./month-summary";

function buildExpense(changes: Partial<ExpenseEntry> = {}): ExpenseEntry {
  return {
    date: "2027-02-10",
    amountMinor: 1000,
    currency: "EUR",
    categoryId: "groceries",
    isFixedCost: false,
    ...changes,
  };
}

const FEBRUARY = { month: "2027-02", startDay: 1, currency: "EUR" as const };

test("an empty month has only zeros and no categories", () => {
  expect(summarizeMonth({ ...FEBRUARY, incomes: [], expenses: [] })).toEqual({
    currency: "EUR",
    incomeMinor: 0,
    fixedCostsMinor: 0,
    everydayCostsMinor: 0,
    totalSpentMinor: 0,
    leftMinor: 0,
    categories: [],
  });
});

test("a month with only refunds has negative spending and more left than income", () => {
  const summary = summarizeMonth({
    ...FEBRUARY,
    incomes: [{ month: "2027-02", amountMinor: 100000, currency: "EUR" }],
    expenses: [buildExpense({ amountMinor: -6000 })],
  });

  expect(summary.totalSpentMinor).toBe(-6000);
  expect(summary.leftMinor).toBe(106000);
});

test("left is negative when spending passes income", () => {
  const summary = summarizeMonth({ ...FEBRUARY, incomes: [], expenses: [buildExpense()] });

  expect(summary.leftMinor).toBe(-1000);
});

test("only entries of the budget month count, not of the calendar month", () => {
  const summary = summarizeMonth({
    ...FEBRUARY,
    startDay: 25,
    incomes: [
      { month: "2027-02", amountMinor: 100000, currency: "EUR" },
      { month: "2027-03", amountMinor: 200000, currency: "EUR" },
    ],
    expenses: [
      buildExpense({ date: "2027-01-24", amountMinor: 1 }),
      buildExpense({ date: "2027-01-25", amountMinor: 10 }),
      buildExpense({ date: "2027-02-24", amountMinor: 100 }),
      buildExpense({ date: "2027-02-25", amountMinor: 1000 }),
    ],
  });

  expect(summary.incomeMinor).toBe(100000);
  expect(summary.totalSpentMinor).toBe(110);
});

test("an expense in another currency is refused", () => {
  const expenses = [buildExpense({ currency: "USD" })];

  expect(() => summarizeMonth({ ...FEBRUARY, incomes: [], expenses })).toThrow();
});

test("an income in another currency is refused", () => {
  const incomes = [{ month: "2027-02", amountMinor: 1000, currency: "USD" as const }];

  expect(() => summarizeMonth({ ...FEBRUARY, incomes, expenses: [] })).toThrow();
});
