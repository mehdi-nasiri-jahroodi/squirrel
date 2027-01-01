import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { recordedTimes } from "../columns";

// Better Auth decides the fields of user, session, account and verification.
export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  ...recordedTimes,
});
