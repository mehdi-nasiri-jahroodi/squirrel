import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { recordedTimes, time } from "../columns";

// Short-lived values, such as the one that ties Google's answer to the browser that asked.
export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: time("expires_at").notNull(),
    ...recordedTimes,
  },
  (table) => [index("verification_identifier_index").on(table.identifier)],
);
