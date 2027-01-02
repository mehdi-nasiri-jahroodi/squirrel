import { budgetMonthOf, budgetMonthPeriod } from "@squirrel/core";
import {
  type BudgetMonth,
  budgetMonthSchema,
  type CalendarDate,
  calendarDateSchema,
  periodSchema,
} from "@squirrel/schemas";

// Only the years 2000 to 2099 exist. At both ends, a budget month can reach over the edge.
export const canOpenMonth = (month: BudgetMonth, startDay: number) =>
  budgetMonthSchema.safeParse(month).success &&
  periodSchema.safeParse(budgetMonthPeriod(month, startDay)).success;

export const canOpenDay = (day: CalendarDate, startDay: number) =>
  calendarDateSchema.safeParse(day).success && canOpenMonth(budgetMonthOf(day, startDay), startDay);

type Asked = { month?: BudgetMonth | undefined; day?: CalendarDate | undefined };

// The month or day in the address, or the current month. With a day, the month is the one it belongs
// to. The router also hands on what the page has refused, so both are checked here.
export function readOpenMonth({ month, day }: Asked, today: CalendarDate, startDay: number) {
  const thisMonth = budgetMonthOf(today, startDay);
  if (day && canOpenDay(day, startDay)) {
    return { today, thisMonth, month: budgetMonthOf(day, startDay), day };
  }
  return { today, thisMonth, month: month && canOpenMonth(month, startDay) ? month : thisMonth };
}

export type OpenMonth = ReturnType<typeof readOpenMonth>;
