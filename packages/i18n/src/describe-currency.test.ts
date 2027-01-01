import { expect, test } from "bun:test";
import { describeCurrency } from "./describe-currency";

test("a currency is shown with its name in the language, and its code", () => {
  expect(describeCurrency("EUR", "en")).toBe("Euro, EUR");
  expect(describeCurrency("CHF", "de")).toBe("Schweizer Franken, CHF");
});
