import type { BudgetMonth, CalendarDate, Money } from "@squirrel/schemas";
import { amountIn } from "../amounts/sum-amounts";
import { budgetMonthPeriod, countDays } from "../dates/budget-month";

export type BudgetStatus = "on_track" | "spending_fast" | "used_up";

const WARNING_POINTS = 15;
// One large purchase in the first week is not a pattern yet. Each household can change the day.
export const DEFAULT_FIRST_WARNING_DAY = 8;

type BudgetCheck = {
  budget: Money | null;
  // Everyday costs only. Fixed costs never use up a budget.
  everydayCosts: Money;
  month: BudgetMonth;
  startDay: number;
  today: CalendarDate;
  // Day of the budget month, not of the calendar month. 1 means no waiting time.
  firstWarningDay: number;
};

function isAheadOfCalendar(budgetMinor: number, everydayCostsMinor: number, check: BudgetCheck) {
  const period = budgetMonthPeriod(check.month, check.startDay);
  const isRunning = period.start <= check.today && check.today <= period.end;
  if (!isRunning) return false;

  // Today counts as passed.
  const daysPassed = countDays({ start: period.start, end: check.today });
  if (daysPassed < check.firstWarningDay) return false;

  // everydayCosts / budget >= daysPassed / daysInMonth + 15%, multiplied out to stay in whole numbers.
  const daysInMonth = countDays(period);
  return (
    everydayCostsMinor * 100 * daysInMonth >=
    budgetMinor * (100 * daysPassed + WARNING_POINTS * daysInMonth)
  );
}

export function getBudgetStatus(check: BudgetCheck): BudgetStatus | null {
  if (!check.budget) return null;

  const budgetMinor = check.budget.amountMinor;
  const everydayCostsMinor = amountIn(check.budget.currency, check.everydayCosts);
  // Without spending, a budget of 0 is not used up.
  if (everydayCostsMinor <= 0) return "on_track";
  if (everydayCostsMinor >= budgetMinor) return "used_up";
  return isAheadOfCalendar(budgetMinor, everydayCostsMinor, check) ? "spending_fast" : "on_track";
}
