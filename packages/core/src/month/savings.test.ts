import { expect, test } from "bun:test";
import type { Money } from "@squirrel/schemas";
import type { MonthSummary } from "./month-summary";
import { findSavingsTarget, type SavingsTarget, summarizeSavings } from "./savings";

function buildTarget(kind: SavingsTarget["kind"], month: string, amountMinor: number) {
  return { kind, month, amountMinor, currency: "EUR" as const };
}

const targets = [
  buildTarget("usual", "2027-06", 60000),
  buildTarget("usual", "2027-01", 50000),
  buildTarget("single_month", "2027-03", 20000),
  buildTarget("single_month", "2027-04", 0),
];

test.each([
  { month: "2026-12", amountMinor: undefined, why: "no target has started" },
  { month: "2027-01", amountMinor: 50000, why: "the usual one starts" },
  { month: "2027-03", amountMinor: 20000, why: "this month has its own" },
  { month: "2027-04", amountMinor: undefined, why: "this month is set to none" },
  { month: "2027-05", amountMinor: 50000, why: "the usual one is back" },
  { month: "2028-01", amountMinor: 60000, why: "the latest usual one applies" },
])("in $month $why", ({ month, amountMinor }) => {
  expect(findSavingsTarget(targets, month)?.amountMinor).toBe(amountMinor);
});

function buildSummary(incomeMinor: number, spentMinor: number): MonthSummary {
  return {
    currency: "EUR",
    incomeMinor,
    fixedCostsMinor: 0,
    everydayCostsMinor: spentMinor,
    totalSpentMinor: spentMinor,
    leftMinor: incomeMinor - spentMinor,
    categories: [],
  };
}

const target = buildTarget("usual", "2027-01", 50000);

test.each([
  { spent: 49999, safeToSpendMinor: 1, savingsUsedMinor: 0, savingsKeptMinor: 50000 },
  { spent: 50000, safeToSpendMinor: 0, savingsUsedMinor: 0, savingsKeptMinor: 50000 },
  { spent: 50001, safeToSpendMinor: 0, savingsUsedMinor: 1, savingsKeptMinor: 49999 },
  { spent: 100000, safeToSpendMinor: 0, savingsUsedMinor: 50000, savingsKeptMinor: 0 },
  { spent: 100001, safeToSpendMinor: 0, savingsUsedMinor: 50000, savingsKeptMinor: 0 },
])("with $spent cents of 100000 spent, $savingsUsedMinor cents of savings are used", (expected) => {
  const { spent, ...savings } = expected;
  const summary = buildSummary(100000, spent);

  expect(summarizeSavings({ summary, target, dueFixedCosts: [] })).toEqual(savings);
});

test("without a target or without income there is no savings result", () => {
  const withIncome = buildSummary(100000, 0);

  expect(summarizeSavings({ summary: withIncome, target: null, dueFixedCosts: [] })).toBeNull();
  expect(summarizeSavings({ summary: buildSummary(0, 0), target, dueFixedCosts: [] })).toBeNull();
});

test("the latest usual target applies, in whatever order they are listed", () => {
  const oldestFirst = [
    buildTarget("usual", "2027-01", 50000),
    buildTarget("usual", "2027-06", 60000),
  ];

  expect(findSavingsTarget(oldestFirst, "2027-07")?.amountMinor).toBe(60000);
  expect(findSavingsTarget(oldestFirst.toReversed(), "2027-07")?.amountMinor).toBe(60000);
});

test("all fixed costs still due count as used savings before they are paid", () => {
  const dueFixedCosts: Money[] = [
    { amountMinor: 50000, currency: "EUR" },
    { amountMinor: 30000, currency: "EUR" },
  ];

  expect(summarizeSavings({ summary: buildSummary(100000, 0), target, dueFixedCosts })).toEqual({
    safeToSpendMinor: 0,
    savingsUsedMinor: 30000,
    savingsKeptMinor: 20000,
  });
});

test("a target or a cost still due in another currency is refused", () => {
  const summary = buildSummary(100000, 0);
  const dollars: Money = { amountMinor: 1000, currency: "USD" };

  expect(() => summarizeSavings({ summary, target: dollars, dueFixedCosts: [] })).toThrow();
  expect(() => summarizeSavings({ summary, target, dueFixedCosts: [dollars] })).toThrow();
});
