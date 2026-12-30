import { expect, test } from "bun:test";
import { readAmount } from "./read-amount";

test.each([
  { typed: "0.5", stored: 50 },
  { typed: "0.45", stored: 45 },
  { typed: "1.45", stored: 145 },
  { typed: "1.05", stored: 105 },
  { typed: "1", stored: 100 },
  { typed: "123", stored: 12300 },
  { typed: "213.1", stored: 21310 },
  { typed: "1234.11", stored: 123411 },
  { typed: "1234.01", stored: 123401 },
  { typed: "12,50", stored: 1250 },
  { typed: " 12.50 ", stored: 1250 },
  { typed: "12.", stored: 1200 },
  { typed: ".5", stored: 50 },
  { typed: "0", stored: 0 },
  { typed: "1.15", stored: 115 },
  { typed: "999999999.99", stored: 99999999999 },
])("typed $typed is stored as $stored cents", ({ typed, stored }) => {
  expect(readAmount(typed, "EUR")).toEqual({ ok: true, amountMinor: stored });
});

// 1,250 is refused here too, so it can never become 1.25 or 1250 by mistake.
test.each(["12.345", "1,250", "1.250", "12.500"])(
  "%p has too many decimals and is refused, not rounded",
  (typed) => {
    expect(readAmount(typed, "EUR")).toEqual({ ok: false, problem: "too_many_decimals" });
  },
);

test.each(["", " ", ".", "abc", "12 €", "1e3", "-20", "1,250.50", "1,250,000", "1.2.3"])(
  "%p is not an amount",
  (typed) => {
    expect(readAmount(typed, "EUR")).toEqual({ ok: false, problem: "invalid" });
  },
);

test("an amount above the limit is refused", () => {
  expect(readAmount("1000000000", "EUR")).toEqual({ ok: false, problem: "too_large" });
});

test("a currency without decimals takes whole amounts only", () => {
  expect(readAmount("1250", "JPY")).toEqual({ ok: true, amountMinor: 1250 });
  expect(readAmount("12.5", "JPY")).toEqual({ ok: false, problem: "too_many_decimals" });
});
