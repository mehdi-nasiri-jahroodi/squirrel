import { type Expense, type NewExpense, newExpenseSchema, type Period } from "@squirrel/schemas";
import type { Db } from "../../db/client";
import { AppError } from "../../shared/app-error";
import { findOwnCategory, findOwnMember } from "../../shared/own-rows";
import { findDisplayCurrency, findExpense, insertExpense, listExpenses } from "./expenses.queries";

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
  if (earlier) return answerAgain(earlier, input);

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
  return answerAgain(faster, input);
}
