import { sqliteTable, text } from "drizzle-orm/sqlite-core";

// Placeholder that proves migrations and queries work. Remove it once real tables exist.
export const systemChecks = sqliteTable("system_checks", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
});
