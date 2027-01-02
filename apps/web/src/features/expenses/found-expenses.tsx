import type { Household } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Expense } from "@squirrel/schemas";
import { Button, EmptyState } from "@squirrel/ui";
import type { ComponentProps } from "react";
import { LoadState } from "../../shared/load-state";
import { ExpenseEntryRow } from "./expense-entry-row";
import { useExpenseFilters } from "./expense-filters-provider";
import { useOpenExpenseForm } from "./expense-form-opener";
import { ExpenseList } from "./expense-list";
import { ExpenseTable } from "./expense-table";
import { focusPage } from "./focus-page";
import { useExpenseEntry, useShowsTable } from "./use-expense-entry";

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
  // The one day on screen. Undefined for a month.
  day: CalendarDate | undefined;
  // All of the month or day, and those of them that fit the filters. Undefined until they are loaded.
  expenses: Expense[] | undefined;
  found: Expense[] | undefined;
  load: ComponentProps<typeof LoadState>["load"];
  // For a month or day without any expense.
  emptyTitle: string;
};

// The rows, or why there are none. The first row of the table is there in both cases.
export function FoundExpenses({
  home,
  today,
  day,
  expenses,
  found,
  load,
  emptyTitle,
}: FoundExpensesProps) {
  const { t } = useTranslation();
  const { addExpense, changeExpense } = useOpenExpenseForm();
  const entry = useExpenseEntry(home, day);
  const showsTable = useShowsTable(entry);

  function explainNone() {
    if (!expenses || !found) return <LoadState errorText={t("expenses.page.error")} load={load} />;
    if (found.length > 0) return null;
    if (expenses.length > 0) return <NothingFound />;
    return (
      <EmptyState
        icon="receipt_long"
        title={emptyTitle}
        // The first row of the table offers it already.
        action={
          !showsTable && (
            <Button icon="add" onClick={addExpense}>
              {t("expense_form.add.action")}
            </Button>
          )
        }
      />
    );
  }

  const list = { expenses: found ?? [], home, today, onOpen: changeExpense };
  return (
    <>
      {showsTable ? (
        <ExpenseTable {...list} entry={<ExpenseEntryRow entry={entry} home={home} />} />
      ) : (
        <ExpenseList {...list} isOneDay={day !== undefined} />
      )}
      {explainNone()}
    </>
  );
}
