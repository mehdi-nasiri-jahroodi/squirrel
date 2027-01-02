import { expect, test } from "bun:test";
import { MAX_DESCRIPTION_LENGTH } from "@squirrel/schemas";
import { EVERYONE, expenseFormSchema, type ExpenseFormValues } from "./expense-form-schema";

const FILLED: ExpenseFormValues = {
  amount: "12.50",
  categoryId: "groceries",
  date: "2027-01-15",
  paidBy: "alex",
  forWhom: EVERYONE,
  note: "",
  isRefund: false,
};

const readError = (values: Partial<ExpenseFormValues>) => {
  const issue = expenseFormSchema("EUR")
    .safeParse({ ...FILLED, ...values })
    .error?.issues.at(0);
  return issue && { field: issue.path.join("."), message: issue.message };
};

test("the form becomes an expense for everyone, without a note", () => {
  expect(expenseFormSchema("EUR").parse(FILLED)).toEqual({
    amountMinor: 1250,
    currency: "EUR",
    categoryId: "groceries",
    date: "2027-01-15",
    paidBy: "alex",
    forWhom: null,
    description: null,
  });
});

test("a refund is saved as a negative amount, and the person and the note are kept", () => {
  const values = { ...FILLED, isRefund: true, forWhom: "mika", note: " Returned shoes " };

  expect(expenseFormSchema("EUR").parse(values)).toMatchObject({
    amountMinor: -1250,
    forWhom: "mika",
    description: "Returned shoes",
  });
});

test("a yen has no smaller unit", () => {
  const schema = expenseFormSchema("JPY");

  expect(schema.parse({ ...FILLED, amount: "1250" })).toMatchObject({
    amountMinor: 1250,
    currency: "JPY",
  });
  expect(schema.safeParse(FILLED).success).toBe(false);
});

test.each([
  { values: { amount: "" }, field: "amount", message: "required" },
  { values: { amount: "0.00" }, field: "amount", message: "zero_amount" },
  { values: { amount: "1,250" }, field: "amount", message: "too_many_decimals" },
  { values: { amount: "1,250.50" }, field: "amount", message: "invalid_amount" },
  { values: { categoryId: "" }, field: "categoryId", message: "required" },
  {
    values: { note: "x".repeat(MAX_DESCRIPTION_LENGTH + 1) },
    field: "note",
    message: "too_long",
  },
])("$values is refused at $field as $message", ({ values, field, message }) => {
  expect(readError(values)).toEqual({ field, message });
});
