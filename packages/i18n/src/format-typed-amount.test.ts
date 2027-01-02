import { expect, test } from "bun:test";
import { formatTypedAmount } from "./format-typed-amount";

test.each([
  { amountMinor: 3420, currency: "EUR", locale: "en", text: "34.20" },
  { amountMinor: 5, currency: "EUR", locale: "en", text: "0.05" },
  { amountMinor: 125000, currency: "EUR", locale: "en", text: "1250.00" },
  { amountMinor: 125000, currency: "EUR", locale: "de", text: "1250,00" },
  { amountMinor: 125000, currency: "EUR", locale: "fa", text: "1250.00" },
  { amountMinor: 99999999999, currency: "EUR", locale: "en", text: "999999999.99" },
  { amountMinor: 1250, currency: "JPY", locale: "en", text: "1250" },
  // Whether it is a refund is a switch in the form.
  { amountMinor: -2500, currency: "EUR", locale: "en", text: "25.00" },
] as const)(
  "$amountMinor $currency in $locale is typed as $text",
  ({ amountMinor, currency, locale, text }) => {
    expect(formatTypedAmount({ amountMinor, currency }, locale)).toBe(text);
  },
);
