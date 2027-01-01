import type { Db } from "../../db/client";
import { household } from "../../db/schema";

// Reads no contents, only whether the table answers.
export function findAnyHousehold(db: Db) {
  return db.select({ id: household.id }).from(household).limit(1);
}
