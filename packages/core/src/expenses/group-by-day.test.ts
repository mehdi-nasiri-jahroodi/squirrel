import { expect, test } from "bun:test";
import { groupByDay } from "./group-by-day";

const expense = (id: string, date: string, amountMinor: number) => ({
  id,
  date,
  amountMinor,
  currency: "EUR" as const,
});

test("each day has its expenses and its total, in the order of the list", () => {
  const supermarket = expense("supermarket", "2027-01-16", 3420);
  const lunch = expense("lunch", "2027-01-16", 1200);
  const toys = expense("toys", "2027-01-14", 1800);

  expect(groupByDay("EUR", [supermarket, lunch, toys])).toEqual([
    { date: "2027-01-16", expenses: [supermarket, lunch], totalMinor: 4620 },
    { date: "2027-01-14", expenses: [toys], totalMinor: 1800 },
  ]);
});

test("a refund lowers the total of its day, also below zero", () => {
  const days = groupByDay("EUR", [
    expense("fuel", "2027-01-15", 6800),
    expense("returned shoes", "2027-01-15", -2500),
    expense("returned toys", "2027-01-14", -1800),
  ]);

  expect(days.map(({ totalMinor }) => totalMinor)).toEqual([4300, -1800]);
});

test("a month without expenses has no days", () => {
  expect(groupByDay("EUR", [])).toEqual([]);
});

test("another currency is refused, not added up", () => {
  expect(() => groupByDay("USD", [expense("lunch", "2027-01-16", 1200)])).toThrow();
});
