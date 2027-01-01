import { and, eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { category, member } from "../db/schema";
import { AppError } from "./app-error";

// For every ID the app sends. A row of another household fails exactly like one that does not
// exist, so nobody learns that it exists elsewhere.

export async function findOwnMember(db: Db, householdId: string, memberId: string) {
  const [found] = await db
    .select()
    .from(member)
    .where(and(eq(member.householdId, householdId), eq(member.id, memberId)));
  if (!found) throw new AppError("member_not_found");
  return found;
}

export async function findOwnCategory(db: Db, householdId: string, categoryId: string) {
  const [found] = await db
    .select()
    .from(category)
    .where(and(eq(category.householdId, householdId), eq(category.id, categoryId)));
  if (!found) throw new AppError("category_not_found");
  return found;
}
