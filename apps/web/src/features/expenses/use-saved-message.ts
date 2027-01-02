import { type Household, useDeleteExpense } from "@squirrel/api-client";
import { budgetMonthOf } from "@squirrel/core";
import { formatMoney, formatShortDate, useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { useToast } from "@squirrel/ui";
import { useReadOpenMonth } from "./use-open-month";
import { useUndo } from "./use-undo";

// Where an expense is when the month or day on screen does not show it. Without that, a message could
// leave the person wondering where it went.
export function useWhereabouts(home: Household) {
  const { t, i18n } = useTranslation();
  const readOpenMonth = useReadOpenMonth(home);

  return ({ date }: Expense) => {
    // Only now: an answer or "Undo" can come after the person has gone to another month.
    const { today, month, day } = readOpenMonth();
    const isShown = day ? date === day : budgetMonthOf(date, home.monthStartDay) === month;
    if (isShown) return {};
    return {
      text: t("expense_form.other_day.text", { day: formatShortDate(date, today, i18n.language) }),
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
