import { expect, test } from "bun:test";
import { changeAmountText } from "./change-amount-text";

test.each([
  { before: "12.5", typed: "12.50", text: "12.50" },
  { before: "12", typed: "12,", text: "12," },
  { before: "", typed: "€12.50", text: "12.50" },
  { before: "", typed: "1 250", text: "1250" },
  { before: "", typed: "1'250,50", text: "1250,50" },
  { before: "", typed: "1 250 000", text: "1250000" },
  // The dot belongs to the currency and not to the amount.
  { before: "", typed: "Fr. 50", text: "50" },
  { before: "", typed: "Rs.50", text: "50" },
  { before: "", typed: "50 kr.", text: "50" },
  { before: "", typed: "12,50 EUR", text: "12,50" },
  { before: "", typed: "US$ 1 250.50", text: "1250.50" },
  // The dash stands for the cents.
  { before: "", typed: "25,- €", text: "25" },
  { before: "", typed: "CHF 25.–", text: "25" },
  { before: "25,", typed: "25,-", text: "25," },
  { before: "", typed: "$.50", text: ".50" },
  // Two separators are no amount, so they stay visible and are refused on saving.
  { before: "", typed: "1,250.50", text: "1,250.50" },
])("'$typed' becomes '$text'", ({ before, typed, text }) => {
  expect(changeAmountText(before, typed, "EUR", false)).toEqual({ text });
});

test.each([
  { before: "12.50", typed: "12.505" },
  { before: "1,25", typed: "1,250" },
  { before: "", typed: "1,250" },
  { before: "", typed: "1.250" },
  { before: "5", typed: "1,250" },
  { before: "100000", typed: "1,250" },
  { before: "1250", typed: "1.250" },
  { before: "", typed: "5-10" },
  { before: "", typed: "12.5 3" },
  { before: "", typed: "5, 10" },
  { before: "", typed: "1. 250" },
  { before: "5100", typed: "5-10" },
  { before: "5", typed: "5Fr. 50" },
  { before: "", typed: "1.5k" },
  { before: "", typed: "1.5 Mio" },
  { before: "", typed: "5 Tsd." },
  { before: "", typed: "Table 4" },
])("'$typed' is refused and '$before' stays", ({ before, typed }) => {
  expect(changeAmountText(before, typed, "EUR", false)).toEqual({
    text: before,
    refusal: "thousands",
  });
});

test.each([
  { before: "", typed: "-25" },
  { before: "", typed: "-€25" },
  { before: "", typed: "€-25" },
  { before: "", typed: "-12.50 €" },
  { before: "", typed: "- 25" },
  { before: "", typed: "25-" },
  { before: "", typed: "25,00- EUR" },
  { before: "", typed: "−25" },
  { before: "", typed: "–25" },
  { before: "", typed: "－25" },
  { before: "", typed: "-1 250.00" },
  { before: "", typed: "(25.00)" },
  { before: "7", typed: "-25" },
  // Pasted over the same amount.
  { before: "25", typed: "-25" },
  { before: "25", typed: "25−" },
])("the minus in '$typed' is refused, and only for a refund it means 25", ({ before, typed }) => {
  expect(changeAmountText(before, typed, "EUR", false)).toEqual({ text: before, refusal: "minus" });

  const { text, refusal } = changeAmountText(before, typed, "EUR", true);
  expect(refusal).toBeUndefined();
  expect(text).toBe(typed.replace(/[^\d.,]/g, ""));
});

test.each([
  { before: "12", typed: "12a" },
  { before: "12", typed: "1-2" },
  { before: "", typed: "-" },
])("a typed sign that is no digit changes '$before' to nothing else", ({ before, typed }) => {
  expect(changeAmountText(before, typed, "EUR", false)).toEqual({ text: before });
});

test("removing always works, also when a second separator leaves", () => {
  expect(changeAmountText("1,2.50", "1,250", "EUR", false)).toEqual({ text: "1,250" });
});

test("a currency without decimals refuses the first one", () => {
  expect(changeAmountText("12.", "12.5", "JPY", false)).toEqual({
    text: "12.",
    refusal: "thousands",
  });
  expect(changeAmountText("", "1,250", "JPY", false)).toEqual({
    text: "",
    refusal: "thousands",
  });
});
