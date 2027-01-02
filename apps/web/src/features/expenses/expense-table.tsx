import type { Household } from "@squirrel/api-client";
import { formatShortDate, useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Expense } from "@squirrel/schemas";
import { Amount, Icon, Table, type TableColumn } from "@squirrel/ui";
import type { ReactNode } from "react";
import { useCategoryLook } from "./use-category-look";

function useExpenseColumns(home: Household, today: CalendarDate): TableColumn<Expense>[] {
  const { t, i18n } = useTranslation();
  const describeCategory = useCategoryLook();
  // Someone who was added a moment ago can be missing until the home loads again.
  const findName = (memberId: string) =>
    home.members.find(({ id }) => id === memberId)?.displayName ?? "";

  return [
    {
      key: "date",
      title: t("expense_form.date.label"),
      width: "13%",
      render: ({ date }) => (
        <span className="text-text-muted">
          {date === today ? t("expenses.today.label") : formatShortDate(date, today, i18n.language)}
        </span>
      ),
    },
    {
      key: "category",
      title: t("expense_form.category.label"),
      width: "20%",
      // As in the list, the category says what the row is about, and never the note.
      isRowTitle: true,
      render: ({ categoryId }) => {
        const { label, icon } = describeCategory(
          home.categories.find(({ id }) => id === categoryId),
        );
        return (
          <span className="flex items-center gap-2.5 font-bold">
            <Icon name={icon} />
            <span className="min-w-0">{label}</span>
          </span>
        );
      },
    },
    {
      key: "note",
      title: t("expense_form.note.label"),
      width: "21%",
      render: ({ description }) => description,
    },
    {
      key: "paid_by",
      title: t("expense_form.paid_by.label"),
      width: "14%",
      render: ({ paidBy }) => findName(paidBy),
    },
    {
      key: "for_whom",
      title: t("expense_form.for_whom.label"),
      width: "14%",
      render: ({ forWhom }) =>
        forWhom === null ? t("expense_form.everyone.label") : findName(forWhom),
    },
    {
      key: "amount",
      title: t("expense_form.amount.label"),
      width: "18%",
      isNumber: true,
      render: (expense) => (
        <span className="font-bold">
          <Amount money={expense} />
        </span>
      ),
    },
  ];
}

type ExpenseTableProps = {
  expenses: Expense[];
  home: Household;
  today: CalendarDate;
  onOpen: (expense: Expense) => void;
  // The first row, for a new expense.
  entry: ReactNode;
};

// The expenses in a wide window, each value in its own column.
export function ExpenseTable({ expenses, home, today, onOpen, entry }: ExpenseTableProps) {
  const { t } = useTranslation();

  return (
    <Table
      label={t("expenses.table.title")}
      columns={useExpenseColumns(home, today)}
      rows={expenses}
      getRowKey={({ id }) => id}
      onOpenRow={onOpen}
      entry={entry}
    />
  );
}
