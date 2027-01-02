import type { Expense } from "@squirrel/schemas";

// A filter that is left out lets everything through.
export type ExpenseFilters = {
  categoryId?: string | undefined;
  paidBy?: string | undefined;
  // Null finds what was for everyone.
  forWhom?: string | null | undefined;
  search: string;
};

type Filtered = Pick<Expense, "categoryId" | "paidBy" | "forWhom" | "description">;

const fits = <Value>(asked: Value | undefined, value: Value) =>
  asked === undefined || asked === value;

// Only what fits all filters and the search together. The search looks in the note and in the name of
// the category, which comes from outside because it is translated.
export function filterExpenses<Listed extends Filtered>(
  expenses: readonly Listed[],
  { categoryId, paidBy, forWhom, search }: ExpenseFilters,
  nameCategory: (categoryId: string) => string,
) {
  const searched = search.trim().toLowerCase();
  const contains = (text: string) => text.toLowerCase().includes(searched);

  return expenses.filter(
    (expense) =>
      fits(categoryId, expense.categoryId) &&
      fits(paidBy, expense.paidBy) &&
      fits(forWhom, expense.forWhom) &&
      (contains(expense.description ?? "") || contains(nameCategory(expense.categoryId))),
  );
}
