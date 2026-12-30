import { expect, test } from "bun:test";
import { MAX_AMOUNT_MINOR, type Money } from "@squirrel/schemas";
import { formatMoney } from "./format-money";

const NO_BREAK_SPACE = "\u00a0";

test.each<[Money, string, string]>([
  [{ amountMinor: 1250, currency: "EUR" }, "en", "€12.50"],
  [{ amountMinor: 125000, currency: "EUR" }, "en", "€1,250.00"],
  [{ amountMinor: 125000, currency: "EUR" }, "de", `1.250,00${NO_BREAK_SPACE}€`],
  [{ amountMinor: -2000, currency: "EUR" }, "en", "-€20.00"],
  [{ amountMinor: 0, currency: "USD" }, "en", "$0.00"],
  [{ amountMinor: 5, currency: "EUR" }, "en", "€0.05"],
  [{ amountMinor: 1250, currency: "JPY" }, "en", "¥1,250"],
  [{ amountMinor: MAX_AMOUNT_MINOR, currency: "EUR" }, "en", "€999,999,999.99"],
])("%j in %s is shown as %s", (money, locale, text) => {
  expect(formatMoney(money, locale)).toBe(text);
});

test("zero decimals can be hidden, other decimals stay", () => {
  const options = { hideZeroDecimals: true };

  expect(formatMoney({ amountMinor: 300000, currency: "EUR" }, "en", options)).toBe("€3,000");
  expect(formatMoney({ amountMinor: 300050, currency: "EUR" }, "en", options)).toBe("€3,000.50");
});
