import type { CalendarDate, Currency, Money } from "@squirrel/schemas";
import { sumAmounts } from "../amounts/sum-amounts";

// The days and the expenses of a day stay in the order they come in. A refund lowers the total.
export function groupByDay<Expense extends Money & { date: CalendarDate }>(
  currency: Currency,
  expenses: Expense[],
) {
  const days = new Map<CalendarDate, Expense[]>();
  for (const expense of expenses) {
    days.set(expense.date, [...(days.get(expense.date) ?? []), expense]);
  }
  return [...days].map(([date, ofDay]) => ({
    date,
    expenses: ofDay,
    totalMinor: sumAmounts(currency, ofDay),
  }));
}
