import type { Household } from "@squirrel/api-client";
import { formatTypedAmount } from "@squirrel/i18n";
import { type CalendarDate, type Expense, newExpenseSchema } from "@squirrel/schemas";
import { EVERYONE, type ExpenseFormValues } from "./expense-form-schema";

export const emptyValues = (home: Household, date: CalendarDate): ExpenseFormValues => ({
  amount: "",
  categoryId: "",
  date,
  paidBy: home.members.find(({ isMe }) => isMe)?.id ?? "",
  forWhom: EVERYONE,
  note: "",
  isRefund: false,
});

export const valuesOf = (expense: Expense, locale: string): ExpenseFormValues => ({
  amount: formatTypedAmount(expense, locale),
  categoryId: expense.categoryId,
  date: expense.date,
  paidBy: expense.paidBy,
  forWhom: expense.forWhom ?? EVERYONE,
  note: expense.description ?? "",
  isRefund: expense.amountMinor < 0,
});

// Money back for an expense. It is a new entry, so it cannot use a category or person that is not
// in the home any more: those stay empty, and the person chooses.
export function refundValuesOf(
  expense: Expense,
  home: Household,
  date: CalendarDate,
  locale: string,
): ExpenseFormValues {
  const values = valuesOf(expense, locale);
  const isListed = (list: { id: string }[], id: string) => list.some((known) => known.id === id);
  return {
    ...values,
    date,
    isRefund: true,
    categoryId: isListed(home.categories, values.categoryId) ? values.categoryId : "",
    paidBy: isListed(home.members, values.paidBy) ? values.paidBy : "",
    forWhom:
      values.forWhom === EVERYONE || isListed(home.members, values.forWhom) ? values.forWhom : "",
  };
}

const FIELDS = newExpenseSchema.keyof().options;

// Everything except the version.
export const hasSameContent = (one: Expense, other: Expense) =>
  FIELDS.every((field) => one[field] === other[field]);

// An old expense keeps its archived category or person. The home lists only active ones, so the
// form adds what the expense has, without its name.
export function addUnlisted(home: Household, expense: Expense, name: string): Household {
  const { categoryId, paidBy, forWhom } = expense;
  const isListed = (list: { id: string }[], id: string) => list.some((known) => known.id === id);
  const categories = isListed(home.categories, categoryId)
    ? []
    : [{ id: categoryId, defaultKey: null, name, icon: null, recentUses: 0 }];
  const members = [...new Set([paidBy, forWhom])]
    .filter((id) => id !== null)
    .filter((id) => !isListed(home.members, id))
    .map((id) => ({
      id,
      displayName: name,
      // Only adults are offered as payers.
      type: id === paidBy ? ("adult" as const) : ("child" as const),
      role: null,
      isMe: false,
      invitedUntil: null,
    }));
  return {
    ...home,
    categories: [...home.categories, ...categories],
    members: [...home.members, ...members],
  };
}
