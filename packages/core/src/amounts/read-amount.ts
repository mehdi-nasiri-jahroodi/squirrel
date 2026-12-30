import { CURRENCY_DECIMALS, type Currency, MAX_AMOUNT_MINOR } from "@squirrel/schemas";

export type AmountProblem = "invalid" | "too_many_decimals" | "too_large";
export type ReadAmount = { ok: true; amountMinor: number } | { ok: false; problem: AmountProblem };

// Digits with at most one separator. It always starts the decimals, never a group of thousands.
// Both signs count, because many phone keyboards offer only the comma.
const AMOUNT = /^(\d*)(?:[.,](\d*))?$/;

// Turns what a person types into minor units. It never rounds: an amount is exact or refused.
// The amount has no sign: whether it is a refund is a separate choice in the form.
export function readAmount(input: string, currency: Currency): ReadAmount {
  const decimals = CURRENCY_DECIMALS[currency];
  const [, whole = "", fraction = ""] = AMOUNT.exec(input.trim()) ?? [];

  if (whole + fraction === "") return { ok: false, problem: "invalid" };
  if (fraction.length > decimals) return { ok: false, problem: "too_many_decimals" };

  // Joined as text, because 1.15 * 100 is not exactly 115.
  const amountMinor = Number(whole + fraction.padEnd(decimals, "0"));
  if (amountMinor > MAX_AMOUNT_MINOR) return { ok: false, problem: "too_large" };

  return { ok: true, amountMinor };
}
