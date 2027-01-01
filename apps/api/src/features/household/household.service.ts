import { type NewHousehold, STARTING_CATEGORY_KEYS } from "@squirrel/schemas";
import type { Db } from "../../db/client";
import { newId } from "../../db/columns";
import { AppError } from "../../shared/app-error";
import { findHousehold, findUserName, hasHousehold, insertHousehold } from "./household.queries";

export async function getMe(db: Db, userId: string, householdId?: string) {
  return {
    // Tells the app when another person has signed in, for example in a second tab.
    id: userId,
    name: await findUserName(db, userId),
    household: householdId ? await findHousehold(db, householdId) : null,
  };
}

export async function createHousehold(db: Db, userId: string, input: NewHousehold) {
  const { name, displayCurrency, timeZone, displayName, otherMembers } = input;
  const householdId = newId();
  const now = Date.now();

  try {
    await insertHousehold(db, {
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
  } catch (cause) {
    // The database allows one household for each login. Asking only after it refused also covers
    // two requests at the same moment.
    if (await hasHousehold(db, userId)) throw new AppError("household_exists");
    throw cause;
  }

  return findHousehold(db, householdId);
}
