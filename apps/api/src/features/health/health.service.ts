import type { Health } from "@squirrel/schemas";
import type { Db } from "../../db/client";
import { findAnyHousehold } from "./health.queries";

export async function getHealth(db: Db): Promise<Health> {
  // Only the answer counts: an empty table is healthy, a missing one throws.
  await findAnyHousehold(db);
  return { status: "ok" };
}
