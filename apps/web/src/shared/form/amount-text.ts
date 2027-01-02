import { type AmountProblem, readAmount } from "@squirrel/core";
import type { Currency } from "@squirrel/schemas";
import { z } from "zod";
import type { FormError } from "./form-error";

const MESSAGES: Record<AmountProblem, FormError> = {
  // Its text says that thousands are written without a separator.
  invalid: "invalid_amount",
  too_many_decimals: "too_many_decimals",
  too_large: "too_large",
};

// Reads what was typed into an AmountInput as minor units: "12.50" becomes 1250.
export function amountText(currency: Currency) {
  return z.string().transform((text, context) => {
    const amount = readAmount(text, currency);
    if (amount.ok) return amount.amountMinor;

    const message: FormError = text.trim() === "" ? "required" : MESSAGES[amount.problem];
    context.addIssue({ code: "custom", message });
    return z.NEVER;
  });
}
