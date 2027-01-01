import { and, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { invite, member } from "../../db/schema";

export type NewMemberRow = typeof member.$inferInsert;

export const raiseVersion = sql`${member.version} + 1`;

export const insertMember = (db: Db, row: NewMemberRow) => db.insert(member).values(row);

export const countMembers = (db: Db, householdId: string) =>
  db.$count(member, and(eq(member.householdId, householdId), isNull(member.archivedAt)));

export async function hasMember(db: Db, householdId: string, memberId: string) {
  const isThis = and(eq(member.householdId, householdId), eq(member.id, memberId));
  return (await db.$count(member, isThis)) > 0;
}

// In any household. Only for telling why a new member could not be saved.
export async function isMemberIdTaken(db: Db, memberId: string) {
  return (await db.$count(member, eq(member.id, memberId))) > 0;
}

// Only an editor, so a household never loses its owner. Together with every link for this person, so
// none that was made while they joined starts to work now.
export const removeEditorLogin = (db: Db, householdId: string, memberId: string) =>
  db.batch([
    db
      .update(member)
      .set({ userId: null, role: null, version: raiseVersion })
      .where(
        and(
          eq(member.householdId, householdId),
          eq(member.id, memberId),
          eq(member.role, "editor"),
        ),
      ),
    db
      .delete(invite)
      .where(and(eq(invite.householdId, householdId), eq(invite.memberId, memberId))),
  ]);
