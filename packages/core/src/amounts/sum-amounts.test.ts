import { expect, test } from "bun:test";
import { sumAmounts } from "./sum-amounts";

test("a refund lowers the sum", () => {
  const amounts = [
    { amountMinor: 6000, currency: "EUR" as const },
    { amountMinor: -2000, currency: "EUR" as const },
  ];
  expect(sumAmounts("EUR", amounts)).toBe(4000);
});

test("no amounts sum up to zero", () => {
  expect(sumAmounts("EUR", [])).toBe(0);
});

test("two currencies are never added", () => {
  const amounts = [
    { amountMinor: 6000, currency: "EUR" as const },
    { amountMinor: 2000, currency: "USD" as const },
  ];
  expect(() => sumAmounts("EUR", amounts)).toThrow("Cannot count USD as EUR");
});
