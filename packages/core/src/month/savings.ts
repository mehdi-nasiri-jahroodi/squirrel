import type { BudgetMonth, Money } from "@squirrel/schemas";
import { amountIn, sumAmounts } from "../amounts/sum-amounts";
import type { MonthSummary } from "./month-summary";

// Usual applies from its month on, single_month to that month only.
export type SavingsTarget = Money & { kind: "usual" | "single_month"; month: BudgetMonth };

// Used and kept always add up to the target. Fixed costs still due count as used before they are paid.
export type SavingsResult = {
  // What can still be spent without using savings, after the fixed costs still due.
  safeToSpendMinor: number;
  savingsUsedMinor: number;
  savingsKeptMinor: number;
};

export function findSavingsTarget(targets: SavingsTarget[], month: BudgetMonth) {
  const exception = targets.find(
    (target) => target.kind === "single_month" && target.month === month,
  );
  const latestUsual = targets
    .filter((target) => target.kind === "usual" && target.month <= month)
    .reduce<SavingsTarget | null>(
      (latest, target) => (latest && latest.month > target.month ? latest : target),
      null,
    );
  const target = exception ?? latestUsual;
  // An amount of 0 means no target.
  return target && target.amountMinor > 0 ? target : null;
}

type SavingsCheck = {
  summary: MonthSummary;
  target: Money | null;
  // Fixed costs of this month that are not posted yet.
  dueFixedCosts: Money[];
};

export function summarizeSavings(check: SavingsCheck): SavingsResult | null {
  const { summary, target, dueFixedCosts } = check;
  if (!target || summary.incomeMinor <= 0) return null;

  const targetMinor = amountIn(summary.currency, target);
  const stillDueMinor = sumAmounts(summary.currency, dueFixedCosts);
  const untilSavingsMinor = summary.leftMinor - stillDueMinor - targetMinor;
  const savingsUsedMinor = Math.min(Math.max(-untilSavingsMinor, 0), targetMinor);

  return {
    safeToSpendMinor: Math.max(untilSavingsMinor, 0),
    savingsUsedMinor,
    savingsKeptMinor: targetMinor - savingsUsedMinor,
  };
}
