import type { Db } from "./client";
import { systemChecks } from "./schema";

// Invented data for local use only.
export function buildSampleData(db: Db) {
  return [
    db.insert(systemChecks).values({ id: "sample-check", label: "The local database works" }),
  ];
}
