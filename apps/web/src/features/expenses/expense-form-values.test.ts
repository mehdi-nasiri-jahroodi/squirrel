import { expect, test } from "bun:test";
import type { Household } from "@squirrel/api-client";
import type { Expense } from "@squirrel/schemas";
import { expenseFormSchema } from "./expense-form-schema";
import { addUnlisted, hasSameContent, refundValuesOf, valuesOf } from "./expense-form-values";

const EXPENSE: Expense = {
  id: "6f0c5b1e-3a52-4f4e-9d5e-0b1c2d3e4f50",
  date: "2027-01-15",
  amountMinor: 125005,
  currency: "EUR",
  categoryId: "groceries",
  description: "Weekly shop",
  paidBy: "alex",
  forWhom: "mika",
  version: 3,
};
const person = (id: string, type: "adult" | "child") => ({
  id,
  displayName: id,
  type,
  role: null,
  isMe: id === "alex",
  invitedUntil: null,
});
const HOME: Household = {
  id: "oak",
  name: "Oak Street",
  displayCurrency: "EUR",
  timeZone: "Europe/Berlin",
  monthStartDay: 1,
  members: [person("alex", "adult"), person("mika", "child")],
  categories: [{ id: "groceries", defaultKey: "groceries", name: null, icon: null, recentUses: 0 }],
};

test.each([
  EXPENSE,
  { ...EXPENSE, amountMinor: -5, description: null, forWhom: null },
  { ...EXPENSE, amountMinor: 1250, currency: "JPY" as const },
])("an expense that is opened and not changed stays exactly the same", (expense) => {
  const { id, version } = expense;
  const read = expenseFormSchema(expense.currency).parse(valuesOf(expense, "en"));
  expect({ ...read, id, version }).toEqual(expense);
  expect(hasSameContent({ ...read, id, version: 9 }, expense)).toBe(true);
  expect(hasSameContent({ ...read, id, version, date: "2027-01-16" }, expense)).toBe(false);
});

test("a refund takes everything from the original except the day, and is negative", () => {
  const values = refundValuesOf(EXPENSE, HOME, "2027-02-03", "en");
  const { id: _id, version: _version, ...content } = EXPENSE;
  expect(expenseFormSchema("EUR").parse(values)).toEqual({
    ...content,
    amountMinor: -125005,
    date: "2027-02-03",
  });
});

test("a refund leaves empty what the home does not offer any more", () => {
  const old = { ...EXPENSE, categoryId: "old", paidBy: "gone", forWhom: "gone" };
  const values = refundValuesOf(old, HOME, "2027-02-03", "en");
  expect(values).toMatchObject({ categoryId: "", paidBy: "", forWhom: "" });
  expect(expenseFormSchema("EUR").safeParse(values).success).toBe(false);
});

test("an old category and person are offered for the expense that has them", () => {
  expect(addUnlisted(HOME, EXPENSE, "Not listed")).toEqual(HOME);

  const old = { ...EXPENSE, categoryId: "old", paidBy: "gone", forWhom: "small" };
  const { categories, members } = addUnlisted(HOME, old, "Not listed");
  expect(categories.at(-1)).toMatchObject({ id: "old", name: "Not listed" });
  expect(members.slice(2)).toMatchObject([
    { id: "gone", displayName: "Not listed", type: "adult" },
    // Never offered as a payer.
    { id: "small", displayName: "Not listed", type: "child" },
  ]);
});
