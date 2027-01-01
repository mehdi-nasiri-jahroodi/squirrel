import type { CalendarDate, Currency } from "@squirrel/schemas";
import { foreignKey, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { newId, recordedTimes, time, version } from "../columns";
import { category } from "./category";
import { household } from "./household";
import { member } from "./member";

export const expense = sqliteTable(
  "expense",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    householdId: text("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    // The day where the money was spent, never a moment.
    date: text("date").$type<CalendarDate>().notNull(),
    // Negative for a refund.
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").$type<Currency>().notNull(),
    categoryId: text("category_id").notNull(),
    description: text("description"),
    paidBy: text("paid_by").notNull(),
    // Empty means everyone.
    forWhom: text("for_whom"),
    // Empty when it was posted automatically.
    createdBy: text("created_by"),
    // Hides the expense. The row stays, so deleting can be undone.
    deletedAt: time("deleted_at"),
    version,
    ...recordedTimes,
  },
  (table) => [
    // Both columns, so the database refuses a category or member of another household. Without an
    // action on delete, so neither can disappear while an expense still needs it.
    foreignKey({
      columns: [table.householdId, table.categoryId],
      foreignColumns: [category.householdId, category.id],
      name: "expense_household_id_category_id_category_foreign",
    }),
    foreignKey({
      columns: [table.householdId, table.paidBy],
      foreignColumns: [member.householdId, member.id],
      name: "expense_household_id_paid_by_member_foreign",
    }),
    foreignKey({
      columns: [table.householdId, table.forWhom],
      foreignColumns: [member.householdId, member.id],
      name: "expense_household_id_for_whom_member_foreign",
    }),
    foreignKey({
      columns: [table.householdId, table.createdBy],
      foreignColumns: [member.householdId, member.id],
      name: "expense_household_id_created_by_member_foreign",
    }),
    // Finds one month without reading the others.
    index("expense_household_id_date_index").on(table.householdId, table.date),
  ],
);
