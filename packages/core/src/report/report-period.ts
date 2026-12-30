import type { BudgetMonth, CalendarDate } from "@squirrel/schemas";
import { budgetMonthOf, budgetMonthPeriod, type Period, shiftMonth } from "../dates/budget-month";

export type ReportChoice =
  "this_month" | "last_3_months" | "last_6_months" | "last_12_months" | "this_year";

function findFirstMonth(choice: ReportChoice, currentMonth: BudgetMonth): BudgetMonth {
  switch (choice) {
    case "this_month":
      return currentMonth;
    case "last_3_months":
      return shiftMonth(currentMonth, -2);
    case "last_6_months":
      return shiftMonth(currentMonth, -5);
    case "last_12_months":
      return shiftMonth(currentMonth, -11);
    case "this_year":
      return `${currentMonth.slice(0, 4)}-01`;
  }
}

// Whole budget months, up to and including the current one.
export function findReportPeriod(
  choice: ReportChoice,
  today: CalendarDate,
  startDay: number,
): Period {
  const currentMonth = budgetMonthOf(today, startDay);
  return {
    start: budgetMonthPeriod(findFirstMonth(choice, currentMonth), startDay).start,
    end: budgetMonthPeriod(currentMonth, startDay).end,
  };
}

// Also months that are only partly in the period.
export function listBudgetMonths(period: Period, startDay: number) {
  const last = budgetMonthOf(period.end, startDay);
  const months: BudgetMonth[] = [];
  for (let month = budgetMonthOf(period.start, startDay); month <= last;) {
    months.push(month);
    month = shiftMonth(month, 1);
  }
  return months;
}
