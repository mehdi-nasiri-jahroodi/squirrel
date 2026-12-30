import type { BudgetMonth, CalendarDate } from "@squirrel/schemas";
import { budgetMonthOf, budgetMonthPeriod, type Period } from "../dates/budget-month";
import type { ExpenseEntry } from "../month/month-summary";
import { listBudgetMonths } from "./report-period";

// Only complete columns count in the average, the highest and the lowest.
export type Completeness = "complete" | "not_finished" | "partly_included";

export type ColumnEntries = {
  firstMonth: BudgetMonth;
  lastMonth: BudgetMonth;
  completeness: Completeness;
  expenses: ExpenseEntry[];
};

const MAX_MONTH_COLUMNS = 12;

type ColumnInput = { period: Period; startDay: number; today: CalendarDate };

function checkCompleteness(whole: Period, { period, today }: ColumnInput): Completeness {
  if (whole.start < period.start || whole.end > period.end) return "partly_included";
  return whole.end < today ? "complete" : "not_finished";
}

export function buildMonthColumns(input: ColumnInput, expenses: ExpenseEntry[]): ColumnEntries[] {
  const { period, startDay } = input;
  const byMonth = new Map<BudgetMonth, ExpenseEntry[]>(
    listBudgetMonths(period, startDay).map((month) => [month, []]),
  );
  for (const expense of expenses) {
    byMonth.get(budgetMonthOf(expense.date, startDay))?.push(expense);
  }

  return [...byMonth].map(([month, ofMonth]) => ({
    firstMonth: month,
    lastMonth: month,
    completeness: checkCompleteness(budgetMonthPeriod(month, startDay), input),
    expenses: ofMonth,
  }));
}

function buildYearColumns(input: ColumnInput, months: ColumnEntries[]): ColumnEntries[] {
  const years = [...new Set(months.map((month) => month.firstMonth.slice(0, 4)))];

  return years.map((year) => {
    const ofYear = months.filter((month) => month.firstMonth.startsWith(year));
    const wholeYear = {
      start: budgetMonthPeriod(`${year}-01`, input.startDay).start,
      end: budgetMonthPeriod(`${year}-12`, input.startDay).end,
    };
    return {
      firstMonth: ofYear.at(0)?.firstMonth ?? `${year}-01`,
      lastMonth: ofYear.at(-1)?.lastMonth ?? `${year}-12`,
      completeness: checkCompleteness(wholeYear, input),
      expenses: ofYear.flatMap((month) => month.expenses),
    };
  });
}

// One column a month, or one a year when there would be too many.
export function chooseColumns(input: ColumnInput, months: ColumnEntries[]) {
  return months.length > MAX_MONTH_COLUMNS
    ? { unit: "year" as const, columns: buildYearColumns(input, months) }
    : { unit: "month" as const, columns: months };
}
