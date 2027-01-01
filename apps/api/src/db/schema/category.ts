import type { CategoryKey } from "@squirrel/schemas";
import { integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { newId, recordedTimes, time, version } from "../columns";
import { household } from "./household";

export const category = sqliteTable(
  "category",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    // Empty for a category the household made itself.
    defaultKey: text("default_key").$type<CategoryKey>(),
    // Empty as long as the name and icon of the default key are used.
    name: text("name"),
    icon: text("icon"),
    sortOrder: integer("sort_order").notNull(),
    archivedAt: time("archived_at"),
    version,
    ...recordedTimes,
  },
  (table) => [
    unique("category_household_id_default_key_unique").on(table.householdId, table.defaultKey),
    // Other tables refer to both columns, so the database refuses a category of another household.
    unique("category_household_id_id_unique").on(table.householdId, table.id),
  ],
);
