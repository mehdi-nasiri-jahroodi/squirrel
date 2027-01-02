import { type Household, useDeleteExpense } from "@squirrel/api-client";
import { budgetMonthOf } from "@squirrel/core";
import { formatMoney, formatShortDate, useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { useToast } from "@squirrel/ui";
import { useOpenMonth } from "./use-open-month";
import { useUndo } from "./use-undo";

// "€34.20 saved", for a new expense and for a change.
export function useSavedText(home: Household) {
  const { t, i18n } = useTranslation();
  const { today, month } = useOpenMonth(home);

  return (saved: Expense) => {
    // It is not in the list that is open now, so the message says where it went.
    const isElsewhere = budgetMonthOf(saved.date, home.monthStartDay) !== month;
    const day = formatShortDate(saved.date, today, i18n.language);
    return {
      title: t("expense_form.saved.text", { amount: formatMoney(saved, i18n.language) }),
      ...(isElsewhere && { text: t("expense_form.other_month.text", { day }) }),
    };
  };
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
        readDoneText: () => t("expense_form.undone.text", { amount }),
        unclearText: t("expense_form.undo_unclear.title", { amount }),
        tooLate: { code: "edit_conflict", text: t("expense_form.undo.error") },
      }),
    });
  };
}
