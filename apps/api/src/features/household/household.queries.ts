import { and, asc, count, desc, eq, gt, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { Db } from "../../db/client";
import { category, expense, household, invite, member, user } from "../../db/schema";

type NewRows = {
  household: typeof household.$inferInsert;
  members: (typeof member.$inferInsert)[];
  categories: (typeof category.$inferInsert)[];
};

// One batch, so a failure saves nothing. One insert for each row, because D1 allows only 100
// values in a statement.
export async function insertHousehold(db: Db, rows: NewRows) {
  await db.batch([
    db.insert(household).values(rows.household),
    ...rows.members.map((row) => db.insert(member).values(row)),
    ...rows.categories.map((row) => db.insert(category).values(row)),
  ]);
}

// Enough to follow a habit, and the same work however long the household exists.
const RECENT_EXPENSES = 100;

// How often each category was used lately, by everyone together. One without a use is missing.
function countRecentUses(db: Db, householdId: string) {
  const recent = db
    .select({ categoryId: expense.categoryId })
    .from(expense)
    .where(and(eq(expense.householdId, householdId), isNull(expense.deletedAt)))
    .orderBy(desc(expense.date))
    .limit(RECENT_EXPENSES)
    .as("recent");
  return db
    .select({ categoryId: recent.categoryId, uses: count() })
    .from(recent)
    .groupBy(recent.categoryId);
}

export async function findHousehold(db: Db, householdId: string) {
  const [[found], members, categories, recentUses] = await db.batch([
    db
      .select({
        id: household.id,
        name: household.name,
        displayCurrency: household.displayCurrency,
        timeZone: household.timeZone,
        monthStartDay: household.monthStartDay,
      })
      .from(household)
      .where(eq(household.id, householdId)),
    db
      .select({
        id: member.id,
        displayName: member.displayName,
        type: member.type,
        role: member.role,
        userId: member.userId,
        // Empty without an open invite.
        invitedUntil: invite.expiresAt,
      })
      .from(member)
      .leftJoin(
        invite,
        and(
          eq(invite.householdId, member.householdId),
          eq(invite.memberId, member.id),
          isNull(invite.usedAt),
          gt(invite.expiresAt, new Date()),
        ),
      )
      .where(and(eq(member.householdId, householdId), isNull(member.archivedAt)))
      .orderBy(asc(member.createdAt)),
    db
      .select({
        id: category.id,
        defaultKey: category.defaultKey,
        name: category.name,
        icon: category.icon,
      })
      .from(category)
      .where(and(eq(category.householdId, householdId), isNull(category.archivedAt)))
      .orderBy(asc(category.sortOrder)),
    countRecentUses(db, householdId),
  ]);
  if (!found) throw new Error("A household was asked for that does not exist");
  return { ...found, members, categories, recentUses };
}

// The name of a person, and the households they belong to, the oldest first.
export async function findPerson(db: Db, userId: string) {
  const own = alias(member, "own");
  const [[found], households] = await db.batch([
    db.select({ name: user.name }).from(user).where(eq(user.id, userId)),
    db
      .select({
        id: household.id,
        name: household.name,
        role: own.role,
        memberCount: db.$count(
          member,
          and(eq(member.householdId, household.id), isNull(member.archivedAt)),
        ),
      })
      .from(own)
      .innerJoin(household, eq(household.id, own.householdId))
      .where(and(eq(own.userId, userId), isNull(own.archivedAt)))
      .orderBy(asc(household.createdAt), asc(household.id)),
  ]);
  if (!found) throw new Error("A session belongs to a person who does not exist");
  return { name: found.name, households };
}

export async function findOwnedHouseholdIds(db: Db, userId: string) {
  const owned = await db
    .select({ id: member.householdId })
    .from(member)
    .where(and(eq(member.userId, userId), eq(member.role, "owner")));
  return owned.map(({ id }) => id);
}

// Whoever it belongs to.
export async function hasHousehold(db: Db, householdId: string) {
  return (await db.$count(household, eq(household.id, householdId))) > 0;
}
