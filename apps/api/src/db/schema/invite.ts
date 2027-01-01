import { foreignKey, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { newId, recordedTimes, time } from "../columns";
import { member } from "./member";

export const invite = sqliteTable(
  "invite",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    householdId: text("household_id").notNull(),
    // The member the new login will belong to.
    memberId: text("member_id").notNull(),
    // The secret itself is only in the link, so a stolen database holds no link that works.
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: time("expires_at").notNull(),
    // Set when someone joins, so the link works once.
    usedAt: time("used_at"),
    ...recordedTimes,
  },
  (table) => [
    foreignKey({
      columns: [table.householdId, table.memberId],
      foreignColumns: [member.householdId, member.id],
      name: "invite_household_id_member_id_member_foreign",
    }).onDelete("cascade"),
    // A new invite replaces the one before, so only the newest link works.
    unique("invite_household_id_member_id_unique").on(table.householdId, table.memberId),
  ],
);
