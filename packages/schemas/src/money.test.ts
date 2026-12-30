import { expect, test } from "bun:test";
import { CURRENCY_DECIMALS, currencySchema, moneySchema } from "./money";

// Written out again on purpose: a changed number would change the meaning of stored amounts.
test("every currency keeps its decimals", () => {
  expect(CURRENCY_DECIMALS).toEqual({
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
  });
});

test("only listed currencies are accepted", () => {
  expect(currencySchema.safeParse("KRW").success).toBe(true);
  expect(currencySchema.safeParse("XXX").success).toBe(false);
  expect(currencySchema.safeParse("eur").success).toBe(false);
});

test.each([
  { amountMinor: -2000, accepted: true },
  { amountMinor: 0, accepted: true },
  { amountMinor: 99_999_999_999, accepted: true },
  { amountMinor: 100_000_000_000, accepted: false },
  { amountMinor: -99_999_999_999, accepted: true },
  { amountMinor: -100_000_000_000, accepted: false },
  { amountMinor: 12.5, accepted: false },
])("an amount of $amountMinor cents is accepted: $accepted", ({ amountMinor, accepted }) => {
  expect(moneySchema.safeParse({ amountMinor, currency: "EUR" }).success).toBe(accepted);
});
