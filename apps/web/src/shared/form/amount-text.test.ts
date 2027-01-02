import { expect, test } from "bun:test";
import { amountText } from "./amount-text";

test("a typed amount becomes minor units", () => {
  expect(amountText("EUR").parse("12.50")).toBe(1250);
  expect(amountText("JPY").parse("1250")).toBe(1250);
});

test.each([
  { text: "", message: "required" },
  { text: "  ", message: "required" },
  { text: "abc", message: "invalid_amount" },
  { text: "1,250.50", message: "invalid_amount" },
  { text: "1,250", message: "too_many_decimals" },
  { text: "1.234", message: "too_many_decimals" },
  { text: "1000000000", message: "too_large" },
])("'$text' is refused as $message", ({ text, message }) => {
  expect(amountText("EUR").safeParse(text).error?.issues.at(0)?.message).toBe(message);
});
