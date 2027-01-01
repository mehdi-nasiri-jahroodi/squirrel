import { z } from "zod";
import { calendarDateSchema } from "./calendar";
import { moneySchema } from "./money";
import { nameSchema } from "./name";

export const MAX_DESCRIPTION_LENGTH = 200;

// An ID from the household the app has loaded. The API checks that it belongs there.
const knownIdSchema = z.string().max(64);

export const newExpenseSchema = z.object({
  // Made by the app. Two taps, or a second try after a lost answer, then save one expense.
  id: z.uuid(),
  date: calendarDateSchema,
  // Negative for a refund.
  amountMinor: moneySchema.shape.amountMinor.refine((amountMinor) => amountMinor !== 0),
  currency: moneySchema.shape.currency,
  categoryId: knownIdSchema,
  // The shop or a note. Without one it is null and never an empty text.
  description: nameSchema(MAX_DESCRIPTION_LENGTH).nullable(),
  paidBy: knownIdSchema,
  // Null means everyone.
  forWhom: knownIdSchema.nullable(),
});
export type NewExpense = z.infer<typeof newExpenseSchema>;

// Counts the changes, starting at 1. A change names the version the person has seen.
const versionSchema = z.int().min(1);

// A saved one, as the API answers it.
export const expenseSchema = newExpenseSchema.extend({ version: versionSchema });
export type Expense = z.infer<typeof expenseSchema>;

// The whole form. The ID is in the address.
export const expenseChangeSchema = expenseSchema.omit({ id: true });
export type ExpenseChange = z.infer<typeof expenseChangeSchema>;

export const expenseVersionSchema = expenseSchema.pick({ version: true });

// The same in an address, where it arrives as text.
export const expenseVersionQuerySchema = z.object({
  version: z.string().regex(/^\d+$/).transform(Number).pipe(versionSchema),
});
