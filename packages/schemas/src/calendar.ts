import { z } from "zod";

export const calendarDateSchema = z.iso.date();
export type CalendarDate = z.infer<typeof calendarDateSchema>;

// The year and month a budget month is named after, such as 2027-01.
export const budgetMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export type BudgetMonth = z.infer<typeof budgetMonthSchema>;

export const monthStartDaySchema = z.int().min(1).max(31);
