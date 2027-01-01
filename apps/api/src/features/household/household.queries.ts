import { and, asc, eq, isNull } from "drizzle-orm";
import type { Db } from "../../db/client";
import { category, household, member, user } from "../../db/schema";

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

export async function findHousehold(db: Db, householdId: string) {
  const [[found], members, categories] = await db.batch([
    db
      .select({
        id: household.id,
        name: household.name,
        displayCurrency: household.displayCurrency,
        timeZone: household.timeZone,
      })
      .from(household)
      .where(eq(household.id, householdId)),
    db
      .select({
        id: member.id,
        displayName: member.displayName,
        type: member.type,
        role: member.role,
      })
      .from(member)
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
  ]);
  if (!found) throw new Error("A member belongs to a household that does not exist");
  return { ...found, members, categories };
}

export async function findUserName(db: Db, userId: string) {
  const [found] = await db.select({ name: user.name }).from(user).where(eq(user.id, userId));
  if (!found) throw new Error("A session belongs to a person who does not exist");
  return found.name;
}

export async function hasHousehold(db: Db, userId: string) {
  return (await db.$count(member, eq(member.userId, userId))) > 0;
}
