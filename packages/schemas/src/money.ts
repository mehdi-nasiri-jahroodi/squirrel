import { z } from "zod";

// Decimals per currency. A fixed list, because browsers and servers disagree for some currencies,
// and a different answer would change the stored amount.
export const CURRENCY_DECIMALS = {
  EUR: 2,
  USD: 2,
  GBP: 2,
  CHF: 2,
  TRY: 2,
  CAD: 2,
  AUD: 2,
  SEK: 2,
  NOK: 2,
  DKK: 2,
  PLN: 2,
  CZK: 2,
  AED: 2,
  CNY: 2,
  INR: 2,
  JPY: 0,
  KRW: 0,
} as const;

export type Currency = keyof typeof CURRENCY_DECIMALS;
// Safe assertion: Object.keys returns exactly the keys of the fixed list above.
export const currencySchema = z.enum(Object.keys(CURRENCY_DECIMALS) as Currency[]);

export const MAX_AMOUNT_MINOR = 99_999_999_999;

// A refund is negative.
export const moneySchema = z.object({
  amountMinor: z.int().min(-MAX_AMOUNT_MINOR).max(MAX_AMOUNT_MINOR),
  currency: currencySchema,
});
export type Money = z.infer<typeof moneySchema>;
