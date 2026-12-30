import type { BudgetMonth, CalendarDate, Currency } from "@squirrel/schemas";
import { sumAmounts } from "../amounts/sum-amounts";
import { budgetMonthPeriod, type Period } from "../dates/budget-month";
import {
  type ExpenseEntry,
  type IncomeEntry,
  type Spending,
  sumSpending,
} from "../month/month-summary";
import {
  buildMonthColumns,
  chooseColumns,
  type ColumnEntries,
  type Completeness,
} from "./report-columns";

export type ReportUnit = "month" | "year";

export type ReportColumn = Spending & {
  firstMonth: BudgetMonth;
  lastMonth: BudgetMonth;
  completeness: Completeness;
  // Without a single expense. That is not the same as a total of 0.
  isEmpty: boolean;
};

export type ReportCategory = {
  categoryId: string;
  // In the order of the columns; null where the category has no expense.
  amountsMinor: (number | null)[];
  totalSpentMinor: number;
  averageMinor: number | null;
  // From 0 to 1; null when refunds bring the category below zero.
  share: number | null;
};

export type Report = Spending & {
  currency: Currency;
  columnUnit: ReportUnit;
  columns: ReportColumn[];
  // From the highest total to the lowest.
  categories: ReportCategory[];
  averageUnit: ReportUnit;
  averageMinor: number | null;
  highest: ReportColumn | null;
  lowest: ReportColumn | null;
  // Only for whole months, because income belongs to a month and not to a day.
  leftMinor: number | null;
};

export type ReportInput = {
  period: Period;
  today: CalendarDate;
  startDay: number;
  currency: Currency;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
};

function countsInAverage({ completeness, expenses }: ColumnEntries) {
  return completeness === "complete" && expenses.length > 0;
}

function averageOf(currency: Currency, averaged: ColumnEntries[], categoryId?: string) {
  if (averaged.length === 0) return null;
  const expenses = averaged
    .flatMap((column) => column.expenses)
    .filter((expense) => categoryId === undefined || expense.categoryId === categoryId);
  // The only rounded amount in a report: to the nearest minor unit.
  return Math.round(sumAmounts(currency, expenses) / averaged.length);
}

function toReportColumn(currency: Currency, column: ColumnEntries): ReportColumn {
  const { expenses, ...labels } = column;
  return { ...labels, isEmpty: expenses.length === 0, ...sumSpending(currency, expenses) };
}

function summarizeCategories(
  currency: Currency,
  columns: ColumnEntries[],
  averaged: ColumnEntries[],
): ReportCategory[] {
  const expenses = columns.flatMap((column) => column.expenses);
  const categoryIds = [...new Set(expenses.map((expense) => expense.categoryId))];

  const categories = categoryIds.map((categoryId) => {
    const amountsMinor = columns.map((column) => {
      const ofCategory = column.expenses.filter((expense) => expense.categoryId === categoryId);
      return ofCategory.length > 0 ? sumAmounts(currency, ofCategory) : null;
    });
    return {
      categoryId,
      amountsMinor,
      totalSpentMinor: amountsMinor.reduce<number>((total, amount) => total + (amount ?? 0), 0),
      averageMinor: averageOf(currency, averaged, categoryId),
    };
  });

  // Categories below zero are left out here, so the shares of the others never pass 100%.
  const sharedMinor = categories.reduce(
    (total, category) => total + Math.max(category.totalSpentMinor, 0),
    0,
  );
  return categories
    .map((category) => ({
      ...category,
      share:
        category.totalSpentMinor < 0 || sharedMinor === 0
          ? null
          : category.totalSpentMinor / sharedMinor,
    }))
    .toSorted((one, other) => other.totalSpentMinor - one.totalSpentMinor);
}

function sumIncome(input: ReportInput, months: ColumnEntries[]) {
  const included = new Set(months.map((month) => month.firstMonth));
  return sumAmounts(
    input.currency,
    input.incomes.filter((income) => included.has(income.month)),
  );
}

function hasOnlyWholeMonths({ period, startDay }: ReportInput, months: ColumnEntries[]) {
  const [first, last] = [months.at(0), months.at(-1)];
  if (!first || !last) return false;
  return (
    budgetMonthPeriod(first.firstMonth, startDay).start === period.start &&
    budgetMonthPeriod(last.lastMonth, startDay).end === period.end
  );
}

export function summarizeReport(input: ReportInput): Report {
  const { period, currency } = input;
  const expenses = input.expenses.filter(
    (expense) => period.start <= expense.date && expense.date <= period.end,
  );
  const months = buildMonthColumns(input, expenses);
  const { unit: columnUnit, columns } = chooseColumns(input, months);

  // A long period without one whole year has an average a month instead.
  const averagedColumns = columns.filter(countsInAverage);
  const averageUnit = averagedColumns.length > 0 ? columnUnit : "month";
  const averaged = averageUnit === columnUnit ? averagedColumns : months.filter(countsInAverage);

  // On a tie the earlier column stays.
  const compared = averagedColumns.map((column) => toReportColumn(currency, column));
  const highest = compared.reduce<ReportColumn | null>(
    (best, column) => (best && best.totalSpentMinor >= column.totalSpentMinor ? best : column),
    null,
  );
  const lowest = compared.reduce<ReportColumn | null>(
    (best, column) => (best && best.totalSpentMinor <= column.totalSpentMinor ? best : column),
    null,
  );

  const spending = sumSpending(currency, expenses);
  return {
    currency,
    columnUnit,
    columns: columns.map((column) => toReportColumn(currency, column)),
    categories: summarizeCategories(currency, columns, averaged),
    ...spending,
    averageUnit,
    averageMinor: averageOf(currency, averaged),
    highest,
    lowest,
    leftMinor: hasOnlyWholeMonths(input, months)
      ? sumIncome(input, months) - spending.totalSpentMinor
      : null,
  };
}
