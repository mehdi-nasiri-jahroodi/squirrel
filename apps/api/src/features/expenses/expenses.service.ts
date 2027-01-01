import {
  type Expense,
  type ExpenseChange,
  type NewExpense,
  newExpenseSchema,
  type Period,
} from "@squirrel/schemas";
import type { Db } from "../../db/client";
import { AppError } from "../../shared/app-error";
import { findOwnCategory, findOwnMember } from "../../shared/own-rows";
import {
  findDisplayCurrency,
  findExpense,
  insertExpense,
  listExpenses,
  markDeleted,
  type SeenExpense,
  unmarkDeleted,
  updateExpense,
} from "./expenses.queries";

export async function getExpenses(db: Db, householdId: string, period: Period) {
  return { expenses: await listExpenses(db, householdId, period) };
}

async function requireActiveCategory(db: Db, householdId: string, categoryId: string) {
  const { archivedAt } = await findOwnCategory(db, householdId, categoryId);
  if (archivedAt) throw new AppError("invalid_input", "categoryId");
}

async function requirePayer(db: Db, householdId: string, memberId: string) {
  const { type, archivedAt } = await findOwnMember(db, householdId, memberId);
  if (type !== "adult" || archivedAt) throw new AppError("invalid_input", "paidBy");
}

async function requireActiveMember(db: Db, householdId: string, memberId: string) {
  const { archivedAt } = await findOwnMember(db, householdId, memberId);
  if (archivedAt) throw new AppError("invalid_input", "forWhom");
}

// Until Phase 12, a household has only one currency.
async function requireDisplayCurrency(db: Db, householdId: string, currency: string) {
  if (currency !== (await findDisplayCurrency(db, householdId))) {
    throw new AppError("invalid_input", "currency");
  }
}

const FIELDS = newExpenseSchema.keyof().options;

const hasSameContent = (saved: Expense, sent: NewExpense) =>
  FIELDS.every((field) => saved[field] === sent[field]);

// The first try was saved, but its answer can have been lost. If the person has corrected the form
// since, they must learn that the old content is saved. A later change of anyone stays.
function answerAgain(saved: Expense, sent: NewExpense) {
  if (saved.version === 1 && !hasSameContent(saved, sent)) {
    throw new AppError("edit_conflict", undefined, saved);
  }
  return saved;
}

export async function addExpense(
  db: Db,
  householdId: string,
  createdBy: string,
  input: NewExpense,
): Promise<Expense> {
  // Before the checks: a category archived since the first try must not turn it into a failure.
  const earlier = await findExpense(db, householdId, input.id);
  if (earlier) return answerAgain(earlier.saved, input);

  await Promise.all([
    requireActiveCategory(db, householdId, input.categoryId),
    requirePayer(db, householdId, input.paidBy),
    input.forWhom !== null && requireActiveMember(db, householdId, input.forWhom),
    requireDisplayCurrency(db, householdId, input.currency),
  ]);

  const saved = await insertExpense(db, { ...input, householdId, createdBy });
  if (saved) return saved;

  // Another request with this ID was faster, or the ID belongs to another household.
  const faster = await findExpense(db, householdId, input.id);
  if (!faster) throw new AppError("invalid_input", "id");
  return answerAgain(faster.saved, input);
}

// The expense as it is now, if it can still be changed.
async function requireExpense(db: Db, householdId: string, expenseId: string) {
  const found = await findExpense(db, householdId, expenseId);
  if (!found) throw new AppError("expense_not_found");
  if (found.deletedAt) throw new AppError("expense_deleted");
  return found.saved;
}

// Someone else was faster. With exactly the same values there is nothing to decide: the answer of
// a first try was lost, or two people made the same correction.
function answerFaster(saved: Expense, sent: NewExpense) {
  if (!hasSameContent(saved, sent)) throw new AppError("edit_conflict", undefined, saved);
  return saved;
}

// Only what changes is checked, so an old expense keeps its archived category or person.
const requireValidChange = (db: Db, householdId: string, saved: Expense, sent: NewExpense) =>
  Promise.all([
    sent.categoryId !== saved.categoryId && requireActiveCategory(db, householdId, sent.categoryId),
    sent.paidBy !== saved.paidBy && requirePayer(db, householdId, sent.paidBy),
    sent.forWhom !== null &&
      sent.forWhom !== saved.forWhom &&
      requireActiveMember(db, householdId, sent.forWhom),
    sent.currency !== saved.currency && requireDisplayCurrency(db, householdId, sent.currency),
  ]);

export async function changeExpense(
  db: Db,
  householdId: string,
  expenseId: string,
  { version, ...content }: ExpenseChange,
): Promise<Expense> {
  const sent = { id: expenseId, ...content };
  const before = await requireExpense(db, householdId, expenseId);
  // Before the checks: who keeps an archived category that someone else has just replaced must learn
  // about that change, and not that the category is wrong.
  if (before.version !== version) return answerFaster(before, sent);

  await requireValidChange(db, householdId, before, sent);

  const saved = await updateExpense(db, householdId, { id: expenseId, version }, content);
  return saved ?? answerFaster(await requireExpense(db, householdId, expenseId), sent);
}

// Says why deleting or restoring changed nothing.
async function refuseWithCurrent(db: Db, householdId: string, { id }: SeenExpense): Promise<never> {
  throw new AppError("edit_conflict", undefined, await requireExpense(db, householdId, id));
}

export async function deleteExpense(db: Db, householdId: string, seen: SeenExpense) {
  const { version } =
    (await markDeleted(db, householdId, seen)) ?? (await refuseWithCurrent(db, householdId, seen));
  return { version };
}

export const restoreExpense = async (
  db: Db,
  householdId: string,
  seen: SeenExpense,
): Promise<Expense> =>
  (await unmarkDeleted(db, householdId, seen)) ?? refuseWithCurrent(db, householdId, seen);
