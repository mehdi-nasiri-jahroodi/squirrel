import type { BudgetMonth, CalendarDate, Currency, Money } from "@squirrel/schemas";
import { sumAmounts } from "../amounts/sum-amounts";
import { budgetMonthOf } from "../dates/budget-month";

// A refund is negative. Fixed means posted by a fixed-cost rule, or a refund of such a cost.
export type ExpenseEntry = Money & { date: CalendarDate; categoryId: string; isFixedCost: boolean };
export type IncomeEntry = Money & { month: BudgetMonth };

// Minor means in minor units, such as cents.
export type Spending = {
  fixedCostsMinor: number;
  everydayCostsMinor: number;
  // Fixed and everyday costs together.
  totalSpentMinor: number;
};
export type CategorySpending = Spending & { categoryId: string };
export type MonthSummary = Spending & {
  currency: Currency;
  incomeMinor: number;
  // Income minus everything spent.
  leftMinor: number;
  categories: CategorySpending[];
};

type MonthEntries = {
  month: BudgetMonth;
  startDay: number;
  currency: Currency;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
};

export function sumSpending(currency: Currency, expenses: ExpenseEntry[]): Spending {
  const fixedCostsMinor = sumAmounts(
    currency,
    expenses.filter((expense) => expense.isFixedCost),
  );
  const everydayCostsMinor = sumAmounts(
    currency,
    expenses.filter((expense) => !expense.isFixedCost),
  );
  return {
    fixedCostsMinor,
    everydayCostsMinor,
    totalSpentMinor: fixedCostsMinor + everydayCostsMinor,
  };
}

// Entries of other months are left out, so a list that is too long cannot change the result.
export function summarizeMonth(entries: MonthEntries): MonthSummary {
  const { month, startDay, currency } = entries;
  const incomes = entries.incomes.filter((income) => income.month === month);
  const expenses = entries.expenses.filter(
    (expense) => budgetMonthOf(expense.date, startDay) === month,
  );

  const incomeMinor = sumAmounts(currency, incomes);
  const spending = sumSpending(currency, expenses);
  const categoryIds = [...new Set(expenses.map((expense) => expense.categoryId))];

  return {
    currency,
    incomeMinor,
    ...spending,
    leftMinor: incomeMinor - spending.totalSpentMinor,
    categories: categoryIds.map((categoryId) => ({
      categoryId,
      ...sumSpending(
        currency,
        expenses.filter((expense) => expense.categoryId === categoryId),
      ),
    })),
  };
}
