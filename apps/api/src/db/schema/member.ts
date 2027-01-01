import type { MemberRole, MemberType } from "@squirrel/schemas";
import { index, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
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
    // One login can be in several households. Without the login, the member and the history stay.
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    displayName: text("display_name").notNull(),
    type: text("type").$type<MemberType>().notNull(),
    role: text("role").$type<MemberRole>(),
    archivedAt: time("archived_at"),
    version,
    ...recordedTimes,
  },
  (table) => [
    // Other tables refer to both columns, so the database refuses a member of another household.
    unique("member_household_id_id_unique").on(table.householdId, table.id),
    // Nobody is in a household twice. Members without a login do not count as equal.
    unique("member_household_id_user_id_unique").on(table.householdId, table.userId),
    // Every start of the app looks for the households of a person.
    index("member_user_id_index").on(table.userId),
  ],
);
