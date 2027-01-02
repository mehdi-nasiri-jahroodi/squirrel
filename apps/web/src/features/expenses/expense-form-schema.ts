import { type Currency, MAX_DESCRIPTION_LENGTH, newExpenseSchema } from "@squirrel/schemas";
import { z } from "zod";
import { amountText } from "../../shared/form/amount-text";
import type { FormError } from "../../shared/form/form-error";
import { requiredText } from "../../shared/member-form-schema";

// A choice needs a value, and an expense for everyone has no person.
export const EVERYONE = "everyone";

// Turns the form into what the API takes, with our messages.
export const expenseFormSchema = (currency: Currency) =>
  z
    .object({
      amount: amountText(currency).refine(
        (amountMinor) => amountMinor !== 0,
        "zero_amount" satisfies FormError,
      ),
      categoryId: requiredText,
      date: newExpenseSchema.shape.date,
      paidBy: requiredText,
      forWhom: requiredText,
      note: z
        .string()
        .trim()
        .max(MAX_DESCRIPTION_LENGTH, "too_long" satisfies FormError)
        .transform((note) => note || null)
        .pipe(newExpenseSchema.shape.description),
      isRefund: z.boolean(),
    })
    .transform(({ amount, isRefund, forWhom, note, ...content }) => ({
      ...content,
      amountMinor: isRefund ? -amount : amount,
      currency,
      description: note,
      forWhom: forWhom === EVERYONE ? null : forWhom,
    }));

// What the form holds.
export type ExpenseFormValues = z.input<ReturnType<typeof expenseFormSchema>>;
