import type { Currency } from "@squirrel/schemas";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { newId, recordedTimes, version } from "../columns";

export const household = sqliteTable("household", {
  id: text("id").primaryKey().$defaultFn(newId),
  name: text("name").notNull(),
  displayCurrency: text("display_currency").$type<Currency>().notNull(),
  timeZone: text("time_zone").notNull(),
  monthStartDay: integer("month_start_day").notNull().default(1),
  version,
  ...recordedTimes,
});
