import type { MemberRole, MemberType } from "@squirrel/schemas";
import { sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { newId, recordedTimes, time, version } from "../columns";
import { household } from "./household";
import { user } from "./user";

export const member = sqliteTable(
  "member",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    // Unique, so one login has one household. Without the login, the member and the history stay.
    userId: text("user_id")
      .unique()
      .references(() => user.id, { onDelete: "set null" }),
    displayName: text("display_name").notNull(),
    type: text("type").$type<MemberType>().notNull(),
    role: text("role").$type<MemberRole>(),
    archivedAt: time("archived_at"),
    version,
    ...recordedTimes,
  },
  // Other tables refer to both columns, so the database refuses a member of another household.
  (table) => [unique("member_household_id_id_unique").on(table.householdId, table.id)],
);
