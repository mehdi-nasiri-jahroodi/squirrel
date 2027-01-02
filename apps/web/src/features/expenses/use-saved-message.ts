import { type Household, useDeleteExpense } from "@squirrel/api-client";
import { budgetMonthOf } from "@squirrel/core";
import { formatMoney, formatShortDate, useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { useToast } from "@squirrel/ui";
import { useExpenseFilters, useFilterExpenses } from "./expense-filters-provider";
import { useReadOpenMonth } from "./use-open-month";
import { useUndo } from "./use-undo";

// Where an expense is when the list on screen does not show it. Without that, a message could leave the
// person wondering where it went.
export function useWhereabouts(home: Household) {
  const { t, i18n } = useTranslation();
  const readOpenMonth = useReadOpenMonth(home);
  const { readFilters } = useExpenseFilters();
  const filter = useFilterExpenses(home);

  return (expense: Expense) => {
    // Only now: an answer or "Undo" can come after the person has changed what is on screen.
    const { today, month, day: openDay } = readOpenMonth();
    const { date } = expense;
    const isInPeriod = openDay
      ? date === openDay
      : budgetMonthOf(date, home.monthStartDay) === month;
    const isHidden = filter([expense], readFilters()).length === 0;
    const day = formatShortDate(date, today, i18n.language);

    if (isInPeriod) return isHidden ? { text: t("expense_form.hidden.text") } : {};
    return {
      text: isHidden
        ? t("expense_form.hidden_other_day.text", { day })
        : t("expense_form.other_day.text", { day }),
    };
  };
}

// "€34.20 saved", for a new expense and for a change.
export function useSavedText(home: Household) {
  const { t, i18n } = useTranslation();
  const describeWhereabouts = useWhereabouts(home);

  return (saved: Expense) => ({
    title: t("expense_form.saved.text", { amount: formatMoney(saved, i18n.language) }),
    ...describeWhereabouts(saved),
  });
}

// Says that a new expense is saved, and offers to take it back.
export function useSavedMessage(home: Household) {
  const { t, i18n } = useTranslation();
  const showToast = useToast();
  const readSavedText = useSavedText(home);
  const undo = useUndo();
  const { mutateAsync: deleteExpense } = useDeleteExpense(home.id);

  return (saved: Expense) => {
    // Found by a second try, after someone else changed or deleted it. The answer does not say which
    // of the two, and "Undo" would take back their change.
    if (saved.version !== 1) {
      showToast({
        title: t("expense_form.changed_since.title"),
        text: t("expense_form.changed_since.text"),
      });
      return;
    }

    const amount = formatMoney(saved, i18n.language);
    showToast({
      ...readSavedText(saved),
      action: undo({
        request: (mayBeSaved) => deleteExpense({ expense: saved, mayBeSaved }),
        describeDone: () => ({ title: t("expense_form.undone.text", { amount }) }),
        unclearText: t("expense_form.undo_unclear.title", { amount }),
        tooLate: { code: "edit_conflict", text: t("expense_form.undo.error") },
      }),
    });
  };
}
