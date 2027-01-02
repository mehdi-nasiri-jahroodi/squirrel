import type { Household } from "@squirrel/api-client";
import { budgetMonthOf } from "@squirrel/core";
import { useSearch } from "@tanstack/react-router";
import { useToday } from "../../shared/use-today";
import { canOpenMonth } from "./open-month";

// The month in the address, or the current one of the home. On another page it is the month that
// Expenses would open with.
export function useOpenMonth({ timeZone, monthStartDay }: Household) {
  const today = useToday(timeZone);
  const { month: asked } = useSearch({ strict: false });
  const thisMonth = budgetMonthOf(today, monthStartDay);
  const month = asked && canOpenMonth(asked, monthStartDay) ? asked : thisMonth;
  return { today, thisMonth, month };
}
