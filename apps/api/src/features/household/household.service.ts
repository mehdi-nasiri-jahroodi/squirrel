import { MAX_OWNED_HOUSEHOLDS, type NewHousehold, STARTING_CATEGORY_KEYS } from "@squirrel/schemas";
import type { Db } from "../../db/client";
import { AppError } from "../../shared/app-error";
import {
  findHousehold,
  findOwnedHouseholdIds,
  findPerson,
  hasHousehold,
  insertHousehold,
} from "./household.queries";

export async function getMe(db: Db, userId: string) {
  const { name, households } = await findPerson(db, userId);
  // The ID tells the app when another person has signed in, for example in a second tab.
  return { id: userId, name, households };
}

export async function getHousehold(db: Db, householdId: string, userId: string) {
  const { members, categories, recentUses, ...household } = await findHousehold(db, householdId);
  return {
    ...household,
    members: members.map(({ userId: login, ...member }) => ({ ...member, isMe: login === userId })),
    categories: categories.map((category) => ({
      ...category,
      recentUses: recentUses.find(({ categoryId }) => categoryId === category.id)?.uses ?? 0,
    })),
  };
}

function saveHousehold(db: Db, userId: string, input: NewHousehold) {
  const { id: householdId, name, displayCurrency, timeZone, displayName, otherMembers } = input;
  const now = Date.now();

  return insertHousehold(db, {
    household: { id: householdId, name, displayCurrency, timeZone },
    // One millisecond apart, because members are listed in the order of this time.
    members: [
      { householdId, userId, displayName, type: "adult" as const, role: "owner" as const },
      ...otherMembers.map((member) => ({ householdId, ...member })),
    ].map((member, index) => ({ ...member, createdAt: new Date(now + index) })),
    categories: STARTING_CATEGORY_KEYS.map((defaultKey, sortOrder) => ({
      householdId,
      defaultKey,
      sortOrder,
    })),
  });
}

// The same ID again is answered as if it had just been saved.
export async function createHousehold(db: Db, userId: string, input: NewHousehold) {
  const ownedIds = await findOwnedHouseholdIds(db, userId);
  if (!ownedIds.includes(input.id)) {
    // Several requests at the same moment can pass this together. It only has to stop floods.
    if (ownedIds.length >= MAX_OWNED_HOUSEHOLDS) throw new AppError("too_many_households");
    await saveHousehold(db, userId, input).catch((cause) =>
      explainFailure(db, userId, input, cause),
    );
  }
  return getHousehold(db, input.id, userId);
}

// Asked only after the database refused, so two requests at the same moment are covered too.
async function explainFailure(db: Db, userId: string, { id }: NewHousehold, cause: unknown) {
  const ownedIds = await findOwnedHouseholdIds(db, userId);
  if (ownedIds.includes(id)) return;
  if (await hasHousehold(db, id)) throw new AppError("invalid_input", "id");
  throw cause;
}
