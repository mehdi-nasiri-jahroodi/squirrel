import { expect, test } from "bun:test";
import type { Money } from "@squirrel/schemas";
import { DEFAULT_FIRST_WARNING_DAY, getBudgetStatus } from "./budget-status";
import { type ExpenseEntry, type IncomeEntry, summarizeMonth } from "./month-summary";
import { findSavingsTarget, type SavingsTarget, summarizeSavings } from "./savings";

// "Example to match" in docs/phases/phase-01.md, with invented data.
const TODAY = "2027-01-10";
const JANUARY = { month: "2027-01", startDay: 1 };

function euros(amount: number): Money {
  return { amountMinor: amount * 100, currency: "EUR" };
}

function buildExpense(categoryId: string, amount: Money, isFixedCost = false): ExpenseEntry {
  return { ...amount, date: "2027-01-05", categoryId, isFixedCost };
}

const salary: IncomeEntry = { ...euros(3000), month: "2027-01" };
const fixedCosts = [buildExpense("rent", euros(900), true), buildExpense("car", euros(250), true)];
const everydayCosts = [
  buildExpense("groceries", { amountMinor: 12050, currency: "EUR" }),
  buildExpense("groceries", { amountMinor: 7950, currency: "EUR" }),
  buildExpense("shopping", euros(60)),
  buildExpense("shopping", euros(-20)),
  buildExpense("car", euros(40)),
];

function summarizeJanuary(everyday = everydayCosts) {
  const expenses = [...fixedCosts, ...everyday];
  return summarizeMonth({ ...JANUARY, currency: "EUR", incomes: [salary], expenses });
}

test("the month has the expected totals", () => {
  expect(summarizeJanuary()).toEqual({
    currency: "EUR",
    incomeMinor: 300000,
    fixedCostsMinor: 115000,
    everydayCostsMinor: 28000,
    totalSpentMinor: 143000,
    leftMinor: 157000,
    categories: [
      { categoryId: "rent", fixedCostsMinor: 90000, everydayCostsMinor: 0, totalSpentMinor: 90000 },
      {
        categoryId: "car",
        fixedCostsMinor: 25000,
        everydayCostsMinor: 4000,
        totalSpentMinor: 29000,
      },
      {
        categoryId: "groceries",
        fixedCostsMinor: 0,
        everydayCostsMinor: 20000,
        totalSpentMinor: 20000,
      },
      {
        categoryId: "shopping",
        fixedCostsMinor: 0,
        everydayCostsMinor: 4000,
        totalSpentMinor: 4000,
      },
    ],
  });
});

test.each([
  { categoryId: "groceries", budget: 400, status: "spending_fast" as const },
  { categoryId: "shopping", budget: 50, status: "spending_fast" as const },
  { categoryId: "car", budget: 100, status: "on_track" as const },
])("$categoryId with a budget of $budget is $status", ({ categoryId, budget, status }) => {
  const category = summarizeJanuary().categories.find((one) => one.categoryId === categoryId);
  const spent: Money = { amountMinor: category?.everydayCostsMinor ?? 0, currency: "EUR" };

  const result = getBudgetStatus({
    ...JANUARY,
    budget: euros(budget),
    everydayCosts: spent,
    today: TODAY,
    firstWarningDay: DEFAULT_FIRST_WARNING_DAY,
  });
  expect(result).toBe(status);
});

const usualTarget: SavingsTarget = { ...euros(500), kind: "usual", month: "2027-01" };
const januaryTarget: SavingsTarget = { ...euros(200), kind: "single_month", month: "2027-01" };

test.each([
  { change: "nothing", safe: 1070, used: 0, kept: 500 },
  { change: "insurance still due", due: 45, safe: 1025, used: 0, kept: 500 },
  { change: "everyday costs of 1500", everyday: 1500, left: 350, safe: 0, used: 150, kept: 350 },
  { change: "everyday costs of 2000", everyday: 2000, left: -150, safe: 0, used: 500, kept: 0 },
])("savings with $change", ({ due, everyday, left = 1570, safe, used, kept }) => {
  const summary = summarizeJanuary(everyday ? [buildExpense("other", euros(everyday))] : undefined);
  const dueFixedCosts = due ? [euros(due)] : [];

  expect(summary.leftMinor).toBe(left * 100);
  expect(summarizeSavings({ summary, target: usualTarget, dueFixedCosts })).toEqual({
    safeToSpendMinor: safe * 100,
    savingsUsedMinor: used * 100,
    savingsKeptMinor: kept * 100,
  });
});

test("a target for January alone leaves February at the usual one", () => {
  const targets = [usualTarget, januaryTarget];
  const target = findSavingsTarget(targets, "2027-01");
  const savings = summarizeSavings({ summary: summarizeJanuary(), target, dueFixedCosts: [] });

  expect(savings?.safeToSpendMinor).toBe(137000);
  expect(findSavingsTarget(targets, "2027-02")).toEqual(usualTarget);
});
