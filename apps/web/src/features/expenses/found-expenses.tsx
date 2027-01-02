import type { Household } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Expense } from "@squirrel/schemas";
import { Button, EmptyState } from "@squirrel/ui";
import { useExpenseFilters } from "./expense-filters-provider";
import { useOpenExpenseForm } from "./expense-form-opener";
import { ExpenseList } from "./expense-list";
import { focusPage } from "./focus-page";

// Something is there, but the filters or the search leave nothing.
function NothingFound() {
  const { t } = useTranslation();
  const { isFiltering, isSearching, clearAll } = useExpenseFilters();

  function nameClearing() {
    if (!isSearching) return t("expenses.clear_filters.action");
    return isFiltering ? t("expenses.clear_both.action") : t("expenses.clear_search.action");
  }

  return (
    <EmptyState
      icon="search"
      title={t("expenses.no_match.title")}
      action={
        <Button
          variant="tonal"
          onClick={(event) => {
            focusPage(event.currentTarget);
            clearAll();
          }}
        >
          {nameClearing()}
        </Button>
      }
    />
  );
}

type FoundExpensesProps = {
  home: Household;
  today: CalendarDate;
  isOneDay: boolean;
  // All of the month or day, and those of them that fit the filters.
  expenses: Expense[];
  found: Expense[];
  // For a month or day without any expense.
  emptyTitle: string;
};

// The rows, or why there are none.
export function FoundExpenses({ expenses, found, emptyTitle, ...list }: FoundExpensesProps) {
  const { t } = useTranslation();
  const { addExpense, changeExpense } = useOpenExpenseForm();

  if (found.length > 0) return <ExpenseList expenses={found} onOpen={changeExpense} {...list} />;
  if (expenses.length > 0) return <NothingFound />;
  return (
    <EmptyState
      icon="receipt_long"
      title={emptyTitle}
      action={
        <Button icon="add" onClick={addExpense}>
          {t("expense_form.add.action")}
        </Button>
      }
    />
  );
}
