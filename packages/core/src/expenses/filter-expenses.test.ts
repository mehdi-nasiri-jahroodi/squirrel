import { expect, test } from "bun:test";
import { sumAmounts } from "../amounts/sum-amounts";
import { type ExpenseFilters, filterExpenses } from "./filter-expenses";

const NAMES: Record<string, string> = { groceries: "Groceries", shopping: "Shopping" };
const expense = (
  id: string,
  categoryId: string,
  amountMinor: number,
  values: { paidBy?: string; forWhom?: string; description?: string } = {},
) => ({
  id,
  categoryId,
  amountMinor,
  currency: "EUR" as const,
  paidBy: "alex",
  forWhom: null,
  description: null,
  ...values,
});

const EXPENSES = [
  expense("weekly shop", "groceries", 5240, { description: "Weekly shop" }),
  expense("bakery", "groceries", 960, { paidBy: "sam", description: "Bakery" }),
  expense("shoes", "shopping", 6000, { forWhom: "mia", description: "Shoes" }),
  expense("returned shoes", "shopping", -2500, { paidBy: "sam", description: "Returned SHOES" }),
  expense("no note", "shopping", 100),
];
const filter = (filters: Partial<ExpenseFilters>) =>
  filterExpenses(EXPENSES, { search: "", ...filters }, (id) => NAMES[id] ?? "");
const find = (filters: Partial<ExpenseFilters>) => filter(filters).map(({ id }) => id);

test("without a filter, every expense stays, in the same order", () => {
  expect(filter({})).toEqual(EXPENSES);
});

test("a refund lowers the total of its category, and of no other", () => {
  expect(sumAmounts("EUR", filter({ categoryId: "shopping" }))).toBe(6000 - 2500 + 100);
  expect(sumAmounts("EUR", filter({ categoryId: "groceries" }))).toBe(5240 + 960);
});

test.each([
  { filters: { categoryId: "groceries" }, found: ["weekly shop", "bakery"] },
  { filters: { paidBy: "sam" }, found: ["bakery", "returned shoes"] },
  { filters: { forWhom: "mia" }, found: ["shoes"] },
  { filters: { forWhom: null }, found: ["weekly shop", "bakery", "returned shoes", "no note"] },
  { filters: { search: "shoes" }, found: ["shoes", "returned shoes"] },
  { filters: { search: "  BAKE " }, found: ["bakery"] },
  { filters: { search: "   " }, found: EXPENSES.map(({ id }) => id) },
  // In a note, and in the name of a category.
  { filters: { search: "shop" }, found: ["weekly shop", "shoes", "returned shoes", "no note"] },
  { filters: { search: "(" }, found: [] },
  {
    filters: { categoryId: "shopping", paidBy: "sam", search: "shoes" },
    found: ["returned shoes"],
  },
  { filters: { categoryId: "groceries", forWhom: "mia" }, found: [] },
])("$filters finds $found", ({ filters, found }) => {
  expect(find(filters)).toEqual([...found]);
});
