import { expect, test } from "bun:test";
import { suggestCurrency } from "./suggest-currency";

test.each([
  ["Europe/Berlin", "EUR"],
  ["Europe/London", "GBP"],
  ["America/New_York", "USD"],
  ["America/Toronto", "CAD"],
  ["Asia/Calcutta", "INR"],
  ["Asia/Kolkata", "INR"],
  ["Asia/Seoul", "KRW"],
  ["Indian/Reunion", "EUR"],
  ["America/Guayaquil", "USD"],
  ["America/Nuuk", "DKK"],
] as const)("in %s, %s is suggested", (timeZone, currency) => {
  expect(suggestCurrency(timeZone)).toBe(currency);
});

test.each(["UTC", "Asia/Tehran", "Europe/Budapest"])(
  "in %s, nothing is suggested, because its currency is not in our list",
  (timeZone) => {
    expect(suggestCurrency(timeZone)).toBe("");
  },
);
