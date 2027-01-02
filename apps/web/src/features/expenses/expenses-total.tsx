import { sumAmounts } from "@squirrel/core";
import { useTranslation } from "@squirrel/i18n";
import type { Currency, Expense } from "@squirrel/schemas";
import { Amount } from "@squirrel/ui";
import { useExpenseFilters } from "./expense-filters-provider";

type ExpensesTotalProps = {
  label: string;
  // All of the month or day, and those of them that fit the filters.
  expenses: Expense[];
  found: Expense[];
  currency: Currency;
};

export function ExpensesTotal({ label, expenses, found, currency }: ExpensesTotalProps) {
  const { t } = useTranslation();
  const { isFiltering, isSearching } = useExpenseFilters();

  return (
    <div className="flex items-center justify-between gap-4 md:grid md:justify-items-end md:gap-0">
      <div className="grid text-sm text-text-muted md:justify-items-end">
        <span>{label}</span>
        {/* So nobody takes a part for the whole. */}
        {(isFiltering || isSearching) && (
          <span>{t("expenses.count.text", { shown: found.length, count: expenses.length })}</span>
        )}
      </div>
      <Amount size="large" money={{ amountMinor: sumAmounts(currency, found), currency }} />
    </div>
  );
}
