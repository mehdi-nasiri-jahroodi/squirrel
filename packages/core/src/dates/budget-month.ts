import type { BudgetMonth, CalendarDate, Period } from "@squirrel/schemas";

export type { Period };

// A later start day names the period after the next month: pay from 25 January is for February.
const LAST_START_DAY_OF_SAME_MONTH = 15;
const MILLISECONDS_PER_DAY = 86_400_000;

export function shiftMonth(month: BudgetMonth, count: number): BudgetMonth {
  const shifted = new Date(`${month}-01T00:00Z`);
  shifted.setUTCMonth(shifted.getUTCMonth() + count);
  return shifted.toISOString().slice(0, 7);
}

export function shiftDay(date: CalendarDate, count: number): CalendarDate {
  const shifted = new Date(`${date}T00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + count);
  return shifted.toISOString().slice(0, 10);
}

function startWithin(calendarMonth: string, startDay: number): CalendarDate {
  const lastDay = Number(shiftDay(`${shiftMonth(calendarMonth, 1)}-01`, -1).slice(8));
  return `${calendarMonth}-${String(Math.min(startDay, lastDay)).padStart(2, "0")}`;
}

function monthsAhead(startDay: number) {
  return startDay > LAST_START_DAY_OF_SAME_MONTH ? 1 : 0;
}

export function budgetMonthOf(date: CalendarDate, startDay: number): BudgetMonth {
  const calendarMonth = date.slice(0, 7);
  const hasStarted = date >= startWithin(calendarMonth, startDay);
  return shiftMonth(calendarMonth, monthsAhead(startDay) - (hasStarted ? 0 : 1));
}

// Both days belong to the period.
export function budgetMonthPeriod(month: BudgetMonth, startDay: number): Period {
  const calendarMonth = shiftMonth(month, -monthsAhead(startDay));
  return {
    start: startWithin(calendarMonth, startDay),
    end: shiftDay(startWithin(shiftMonth(calendarMonth, 1), startDay), -1),
  };
}

// Counts the first and the last day too.
export function countDays({ start, end }: Period) {
  return (Date.parse(end) - Date.parse(start)) / MILLISECONDS_PER_DAY + 1;
}
