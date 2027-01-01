import { budgetMonthPeriod } from "@squirrel/core";
import { type BudgetMonth, budgetMonthSchema, periodSchema } from "@squirrel/schemas";

// Only the years 2000 to 2099 exist. At both ends, a budget month can reach over the edge.
export const canOpenMonth = (month: BudgetMonth, startDay: number) =>
  budgetMonthSchema.safeParse(month).success &&
  periodSchema.safeParse(budgetMonthPeriod(month, startDay)).success;
