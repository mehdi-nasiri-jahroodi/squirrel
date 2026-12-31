import { sqliteTable, text } from "drizzle-orm/sqlite-core";

// No longer used. The last step of Phase 3 drops it: dropping it earlier would break the version
// that is still online while a deploy runs.
export const systemChecks = sqliteTable("system_checks", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
});
