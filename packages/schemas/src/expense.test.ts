import { expect, test } from "bun:test";
import {
  expenseChangeSchema,
  expenseVersionQuerySchema,
  MAX_DESCRIPTION_LENGTH,
  newExpenseSchema,
} from "./expense";

const EXPENSE = {
  id: "6f0c5b1e-3a52-4f4e-9d5e-0b1c2d3e4f50",
  date: "2027-01-15",
  amountMinor: 1250,
  currency: "EUR",
  categoryId: "groceries",
  description: null,
  paidBy: "member-alex",
  forWhom: null,
};

const { forWhom: _forWhom, ...WITHOUT_FOR_WHOM } = EXPENSE;

test.each([
  { name: "an expense without a note, for everyone", input: EXPENSE, accepted: true },
  { name: "a refund", input: { ...EXPENSE, amountMinor: -1250 }, accepted: true },
  { name: "an amount of 0", input: { ...EXPENSE, amountMinor: 0 }, accepted: false },
  { name: "half a cent", input: { ...EXPENSE, amountMinor: 12.5 }, accepted: false },
  { name: "29 February in a leap year", input: { ...EXPENSE, date: "2028-02-29" }, accepted: true },
  {
    name: "29 February in another year",
    input: { ...EXPENSE, date: "2027-02-29" },
    accepted: false,
  },
  {
    name: "a moment instead of a day",
    input: { ...EXPENSE, date: "2027-01-15T10:00Z" },
    accepted: false,
  },
  {
    name: "the longest note",
    input: { ...EXPENSE, description: "a".repeat(MAX_DESCRIPTION_LENGTH) },
    accepted: true,
  },
  {
    name: "a longer note",
    input: { ...EXPENSE, description: "a".repeat(MAX_DESCRIPTION_LENGTH + 1) },
    accepted: false,
  },
  { name: "an empty note", input: { ...EXPENSE, description: " " }, accepted: false },
  { name: "an ID that is not random", input: { ...EXPENSE, id: "expense-1" }, accepted: false },
  // Left out by mistake, it would silently mean everyone.
  { name: "nothing said about for whom", input: WITHOUT_FOR_WHOM, accepted: false },
])("$name is accepted: $accepted", ({ input, accepted }) => {
  expect(newExpenseSchema.safeParse(input).success).toBe(accepted);
});

test("a change needs the version the person has seen, and leaves out an ID", () => {
  const { id: _id, ...content } = EXPENSE;

  expect(expenseChangeSchema.safeParse(EXPENSE).success).toBe(false);
  expect(expenseChangeSchema.safeParse({ ...EXPENSE, version: 2 })).toMatchObject({
    success: true,
    data: { ...content, version: 2 },
  });
  expect(expenseChangeSchema.parse({ ...EXPENSE, version: 2 })).not.toHaveProperty("id");
});

test.each([
  { text: "2", version: 2 },
  { text: "0", version: undefined },
  { text: "", version: undefined },
  { text: "2.0", version: undefined },
  { text: "1e3", version: undefined },
  { text: "9".repeat(20), version: undefined },
])("the version $text in an address is read as $version", ({ text, version }) => {
  expect(expenseVersionQuerySchema.safeParse({ version: text }).data?.version).toBe(version);
});
