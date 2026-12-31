import { readAmount } from "@squirrel/core";
import type { Currency } from "@squirrel/schemas";
import { z } from "zod";
import type { FormError } from "./form-error";

// Reads what was typed into an AmountInput as minor units: "12.50" becomes 1250.
export function amountText(currency: Currency) {
  return z.string().transform((text, context) => {
    const amount = readAmount(text, currency);
    if (amount.ok) return amount.amountMinor;

    const message: FormError = text.trim() === "" ? "required" : amount.problem;
    context.addIssue({ code: "custom", message });
    return z.NEVER;
  });
}
