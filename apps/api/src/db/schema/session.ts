import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { recordedTimes, time } from "../columns";
import { user } from "./user";

// One row for each signed-in device.
export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: time("expires_at").notNull(),
    // Better Auth needs these two columns. They stay empty.
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...recordedTimes,
  },
  (table) => [index("session_user_id_index").on(table.userId)],
);
