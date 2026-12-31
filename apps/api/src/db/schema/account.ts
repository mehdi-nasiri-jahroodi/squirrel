import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { recordedTimes, time } from "../columns";
import { user } from "./user";

// One row for each way a person signs in, such as Google or a password.
export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    // The hash, never the password itself.
    password: text("password"),
    // Better Auth needs the columns for tokens. They stay empty.
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_token_expires_at"),
    refreshTokenExpiresAt: time("refresh_token_expires_at"),
    scope: text("scope"),
    ...recordedTimes,
  },
  (table) => [index("account_user_id_index").on(table.userId)],
);
