import { expect, test } from "bun:test";
import { currencySymbol, emptyAmount } from "./currency-symbol";

test.each([
  { currency: "EUR", locale: "en", symbol: "€", empty: "0.00" },
  { currency: "EUR", locale: "de", symbol: "€", empty: "0,00" },
  { currency: "JPY", locale: "en", symbol: "¥", empty: "0" },
  { currency: "CHF", locale: "en", symbol: "CHF", empty: "0.00" },
] as const)("$currency in $locale is $symbol$empty", ({ currency, locale, symbol, empty }) => {
  expect(currencySymbol(currency, locale)).toBe(symbol);
  expect(emptyAmount(currency, locale)).toBe(empty);
});
