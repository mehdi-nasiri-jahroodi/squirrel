import { z } from "zod";

// Only the years 2000 to 2099. That catches typos such as 0207-01-10, and month calculations
// compare text, which needs years of four digits.
export const calendarDateSchema = z.iso.date().startsWith("20");
export type CalendarDate = z.infer<typeof calendarDateSchema>;

// A leap year.
const MAX_PERIOD_DAYS = 366;
const MILLISECONDS_PER_DAY = 86_400_000;

// Both days belong to it. The limit keeps one request from reading the whole history.
export const periodSchema = z.object({ start: calendarDateSchema, end: calendarDateSchema }).refine(
  ({ start, end }) => {
    const daysAfterStart = (Date.parse(end) - Date.parse(start)) / MILLISECONDS_PER_DAY;
    return daysAfterStart >= 0 && daysAfterStart < MAX_PERIOD_DAYS;
  },
  { path: ["end"] },
);
export type Period = z.infer<typeof periodSchema>;

// The year and month a budget month is named after, such as 2027-01.
export const budgetMonthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);
export type BudgetMonth = z.infer<typeof budgetMonthSchema>;

export const monthStartDaySchema = z.int().min(1).max(31);
