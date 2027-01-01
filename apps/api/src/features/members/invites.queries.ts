import { and, eq, exists, gt, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { Db } from "../../db/client";
import { household, invite, member } from "../../db/schema";
import { insertMember, type NewMemberRow, raiseVersion } from "./members.queries";

type NewInviteRow = typeof invite.$inferInsert;

const isInviteOf = (householdId: string, memberId: string) =>
  and(eq(invite.householdId, householdId), eq(invite.memberId, memberId));

// One batch, so nobody is added without an invite, and the old link ends only with a new one.
// Of two requests with the same new person, the second finds the person and only replaces the link.
// An ID from another household is skipped too, and then the invite refers to nobody and fails.
export async function saveInvite(db: Db, row: NewInviteRow, newMember?: NewMemberRow) {
  const replaceInvite = [
    db.delete(invite).where(isInviteOf(row.householdId, row.memberId)),
    db.insert(invite).values(row),
  ] as const;
  if (newMember)
    await db.batch([insertMember(db, newMember).onConflictDoNothing(), ...replaceInvite]);
  else await db.batch(replaceInvite);
}

// A used one stays, so the person who joined with it still finds the home through the old link.
export const deleteUnusedInvite = (db: Db, householdId: string, memberId: string) =>
  db.delete(invite).where(and(isInviteOf(householdId, memberId), isNull(invite.usedAt)));

export async function findInvite(db: Db, tokenHash: string) {
  // Only the owner invites, and a household has one.
  const owner = alias(member, "owner");
  const [found] = await db
    .select({
      householdId: invite.householdId,
      householdName: household.name,
      memberName: member.displayName,
      // Empty until someone has joined as this member.
      joinedUserId: member.userId,
      inviterName: owner.displayName,
      expiresAt: invite.expiresAt,
      usedAt: invite.usedAt,
    })
    .from(invite)
    .innerJoin(household, eq(household.id, invite.householdId))
    .innerJoin(member, eq(member.id, invite.memberId))
    .innerJoin(owner, and(eq(owner.householdId, invite.householdId), eq(owner.role, "owner")))
    .where(eq(invite.tokenHash, tokenHash));
  return found;
}

// Both statements check again that the invite is open, and run as one. So of two people at the same
// moment, only one joins. It fails for someone who is in the household already, and saves nothing.
export async function joinWithInvite(db: Db, tokenHash: string, userId: string, now: Date) {
  const isOpen = and(
    eq(invite.tokenHash, tokenHash),
    isNull(invite.usedAt),
    gt(invite.expiresAt, now),
  );
  await db.batch([
    db
      .update(member)
      .set({ userId, role: "editor", version: raiseVersion })
      .where(
        and(
          isNull(member.userId),
          exists(
            db
              .select({ id: invite.id })
              .from(invite)
              .where(and(isOpen, eq(invite.memberId, member.id))),
          ),
        ),
      ),
    db
      .update(invite)
      .set({ usedAt: now })
      .where(
        and(
          isOpen,
          exists(
            db
              .select({ id: member.id })
              .from(member)
              .where(and(eq(member.id, invite.memberId), eq(member.userId, userId))),
          ),
        ),
      ),
  ]);
}
