import type { Expense, NewExpense, Period } from "@squirrel/schemas";
import { and, between, desc, eq, isNotNull, isNull, type SQL, sql } from "drizzle-orm";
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

// Also a deleted one. Whether it is deleted stands beside it, so it never gets into an answer.
export async function findExpense(
  db: Db,
  householdId: string,
  expenseId: string,
): Promise<{ saved: Expense; deletedAt: Date | null } | undefined> {
  const [found] = await db
    .select({ saved: SHOWN_FIELDS, deletedAt: expense.deletedAt })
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

// An expense as a person has seen it.
export type SeenExpense = Pick<Expense, "id" | "version">;

// Checks and saves in one statement, so nothing can happen in between. Answers undefined if the
// expense is not in this household, has another version, or is not in the needed state.
async function updateSeenExpense(
  db: Db,
  householdId: string,
  { id, version }: SeenExpense,
  neededState: SQL,
  values: Partial<NewExpenseRow>,
): Promise<Expense | undefined> {
  const [saved] = await db
    .update(expense)
    .set({ ...values, version: sql`${expense.version} + 1` })
    .where(
      and(
        eq(expense.householdId, householdId),
        eq(expense.id, id),
        eq(expense.version, version),
        neededState,
      ),
    )
    .returning(SHOWN_FIELDS);
  return saved;
}

export const updateExpense = (
  db: Db,
  householdId: string,
  seen: SeenExpense,
  content: Omit<NewExpense, "id">,
) => updateSeenExpense(db, householdId, seen, isNull(expense.deletedAt), content);

export const markDeleted = (db: Db, householdId: string, seen: SeenExpense) =>
  updateSeenExpense(db, householdId, seen, isNull(expense.deletedAt), { deletedAt: new Date() });

export const unmarkDeleted = (db: Db, householdId: string, seen: SeenExpense) =>
  updateSeenExpense(db, householdId, seen, isNotNull(expense.deletedAt), { deletedAt: null });

export async function findDisplayCurrency(db: Db, householdId: string) {
  const [found] = await db
    .select({ displayCurrency: household.displayCurrency })
    .from(household)
    .where(eq(household.id, householdId));
  return found?.displayCurrency;
}
