import type { Expense, Period } from "@squirrel/schemas";
import { and, between, desc, eq, isNull } from "drizzle-orm";
import type { Db } from "../../db/client";
import { expense, household } from "../../db/schema";

type NewExpenseRow = typeof expense.$inferInsert;

const SHOWN_FIELDS = {
  id: expense.id,
  date: expense.date,
  amountMinor: expense.amountMinor,
  currency: expense.currency,
  categoryId: expense.categoryId,
  description: expense.description,
  paidBy: expense.paidBy,
  forWhom: expense.forWhom,
  version: expense.version,
};

// The newest day first, and within a day what was entered last.
export const listExpenses = (
  db: Db,
  householdId: string,
  { start, end }: Period,
): Promise<Expense[]> =>
  db
    .select(SHOWN_FIELDS)
    .from(expense)
    .where(
      and(
        eq(expense.householdId, householdId),
        between(expense.date, start, end),
        isNull(expense.deletedAt),
      ),
    )
    .orderBy(desc(expense.date), desc(expense.createdAt), desc(expense.id));

// Also a deleted one.
export async function findExpense(
  db: Db,
  householdId: string,
  expenseId: string,
): Promise<Expense | undefined> {
  const [found] = await db
    .select(SHOWN_FIELDS)
    .from(expense)
    .where(and(eq(expense.householdId, householdId), eq(expense.id, expenseId)));
  return found;
}

// Saves nothing and answers undefined if the ID is taken, in this household or another one.
export async function insertExpense(db: Db, row: NewExpenseRow): Promise<Expense | undefined> {
  const [saved] = await db
    .insert(expense)
    .values(row)
    .onConflictDoNothing({ target: expense.id })
    .returning(SHOWN_FIELDS);
  return saved;
}

export async function findDisplayCurrency(db: Db, householdId: string) {
  const [found] = await db
    .select({ displayCurrency: household.displayCurrency })
    .from(household)
    .where(eq(household.id, householdId));
  return found?.displayCurrency;
}
