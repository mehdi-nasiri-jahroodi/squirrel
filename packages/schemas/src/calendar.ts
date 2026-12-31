import { z } from "zod";

// Only the years 2000 to 2099. That catches typos such as 0207-01-10, and month calculations
// compare text, which needs years of four digits.
export const calendarDateSchema = z.iso.date().startsWith("20");
export type CalendarDate = z.infer<typeof calendarDateSchema>;

// The year and month a budget month is named after, such as 2027-01.
export const budgetMonthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);
export type BudgetMonth = z.infer<typeof budgetMonthSchema>;

export const monthStartDaySchema = z.int().min(1).max(31);
