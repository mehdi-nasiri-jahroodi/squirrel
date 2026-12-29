import type { Db } from "../../db/client";
import { systemChecks } from "../../db/schema";

export function findSystemCheck(db: Db) {
  return db.select().from(systemChecks).limit(1);
}
