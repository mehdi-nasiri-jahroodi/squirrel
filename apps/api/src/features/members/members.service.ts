import { MAX_MEMBERS, type MemberToAdd } from "@squirrel/schemas";
import type { Db } from "../../db/client";
import { AppError } from "../../shared/app-error";
import { findOwnMember } from "../../shared/own-rows";
import {
  countMembers,
  hasMember,
  insertMember,
  isMemberIdTaken,
  removeEditorLogin,
} from "./members.queries";

export async function requireRoom(db: Db, householdId: string) {
  if ((await countMembers(db, householdId)) >= MAX_MEMBERS) throw new AppError("too_many_members");
}

// The same ID again is answered as if it had just been saved.
export async function addMember(db: Db, householdId: string, { id, ...person }: MemberToAdd) {
  if (!(await hasMember(db, householdId, id))) {
    await requireRoom(db, householdId);
    try {
      await insertMember(db, { id, householdId, ...person });
    } catch (cause) {
      // Another request with this ID can have been faster.
      if (!(await hasMember(db, householdId, id))) {
        if (await isMemberIdTaken(db, id)) throw new AppError("invalid_input", "id");
        throw cause;
      }
    }
  }
  return { id };
}

// The person stays in the list with everything they entered, and can be invited again.
export async function removeAccess(db: Db, householdId: string, memberId: string) {
  const { role } = await findOwnMember(db, householdId, memberId);
  if (role === "owner") throw new AppError("invalid_input", "memberId");
  // Removed already. An invite sent since then stays open.
  if (role === null) return;
  await removeEditorLogin(db, householdId, memberId);
}
