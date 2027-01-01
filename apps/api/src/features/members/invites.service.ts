import type { NewInvite } from "@squirrel/schemas";
import type { Db } from "../../db/client";
import { AppError } from "../../shared/app-error";
import { findOwnMembership } from "../../shared/household-check";
import { findOwnMember } from "../../shared/own-rows";
import { createSecret, hashSecret } from "./invite-secret";
import { deleteUnusedInvite, findInvite, joinWithInvite, saveInvite } from "./invites.queries";
import { hasMember, isMemberIdTaken } from "./members.queries";
import { requireRoom } from "./members.service";

export const INVITE_VALID_MS = 7 * 24 * 60 * 60 * 1000;

async function requireInvitable(db: Db, householdId: string, memberId: string) {
  const { type, archivedAt, userId } = await findOwnMember(db, householdId, memberId);
  if (type !== "adult" || archivedAt) throw new AppError("invalid_input", "memberId");
  if (userId) throw new AppError("member_has_login");
}

// The answer holds the secret, this one time. Only its hash is saved.
export async function createInvite(
  db: Db,
  householdId: string,
  { memberId, displayName }: NewInvite,
) {
  const isNew = displayName !== undefined && !(await hasMember(db, householdId, memberId));
  if (isNew) await requireRoom(db, householdId);
  else await requireInvitable(db, householdId, memberId);

  const secret = createSecret();
  const expiresAt = new Date(Date.now() + INVITE_VALID_MS);
  const invite = { householdId, memberId, tokenHash: await hashSecret(secret), expiresAt };
  try {
    if (isNew) {
      await saveInvite(db, invite, { id: memberId, householdId, displayName, type: "adult" });
    } else {
      await saveInvite(db, invite);
    }
  } catch (cause) {
    if (isNew && (await isMemberIdTaken(db, memberId))) {
      throw new AppError("invalid_input", "memberId");
    }
    throw cause;
  }
  // The person can have joined with the old link in the meantime. Then the new one leads nowhere.
  await requireInvitable(db, householdId, memberId);
  return { memberId, secret, expiresAt };
}

export async function cancelInvite(db: Db, householdId: string, memberId: string) {
  const { userId } = await findOwnMember(db, householdId, memberId);
  // Too late. Without this, the owner would believe that nobody has joined.
  if (userId) throw new AppError("member_has_login");
  await deleteUnusedInvite(db, householdId, memberId);
}

// What the link leads to. Nothing changes, because messaging apps open links for a preview.
export async function openInvite(db: Db, secret: string, userId: string | undefined) {
  const invite = await findInvite(db, await hashSecret(secret));
  if (!invite) throw new AppError("invite_ended");

  const { householdId, householdName, memberName, inviterName, expiresAt } = invite;
  // People use the old message to open the app.
  if (userId && invite.joinedUserId === userId) return { status: "joined" as const, householdId };
  if (invite.usedAt || invite.joinedUserId || expiresAt <= new Date()) {
    throw new AppError("invite_ended");
  }
  // The link is for someone else, and stays open for them.
  if (userId && (await findOwnMembership(db, householdId, userId))) {
    return { status: "already_in_household" as const, householdId, householdName, memberName };
  }
  return { status: "open" as const, householdName, memberName, inviterName, expiresAt };
}

export async function acceptInvite(db: Db, secret: string, userId: string) {
  const tokenHash = await hashSecret(secret);
  const invite = await findInvite(db, tokenHash);
  if (!invite) throw new AppError("invite_ended");
  const { householdId } = invite;

  try {
    await joinWithInvite(db, tokenHash, userId, new Date());
  } catch (cause) {
    // The database allows each login once in a household.
    if (await findOwnMembership(db, householdId, userId)) {
      throw new AppError("already_in_household");
    }
    throw cause;
  }
  // Read again, so a second tap is answered like the first, and everyone else learns that it ended.
  const joined = await findInvite(db, tokenHash);
  if (joined?.joinedUserId !== userId) throw new AppError("invite_ended");
  return { householdId };
}
