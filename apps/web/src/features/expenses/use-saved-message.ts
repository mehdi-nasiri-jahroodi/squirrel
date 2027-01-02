import { type Household, RequestError, useDeleteExpense } from "@squirrel/api-client";
import { budgetMonthOf } from "@squirrel/core";
import { formatMoney, formatShortDate, useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { useToast } from "@squirrel/ui";
import { useFailureToast } from "../../shared/use-failure-toast";
import { useOpenMonth } from "./use-open-month";

// Says that a new expense is saved, and offers to take it back.
export function useSavedMessage(home: Household) {
  const { t, i18n } = useTranslation();
  const showToast = useToast();
  const sayWhatFailed = useFailureToast();
  const { mutateAsync: deleteExpense } = useDeleteExpense(home.id);
  const { today, month } = useOpenMonth(home);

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
    // It is not in the list that is open now, so the message says where it went.
    const isElsewhere = budgetMonthOf(saved.date, home.monthStartDay) !== month;

    async function undo() {
      try {
        await deleteExpense(saved);
        showToast({ title: t("expense_form.undone.text", { amount }) });
      } catch (cause) {
        if (cause instanceof RequestError && cause.code === "edit_conflict") {
          showToast({ title: t("expense_form.undo.error") });
        } else sayWhatFailed(cause);
      }
    }

    showToast({
      title: t("expense_form.saved.text", { amount }),
      ...(isElsewhere && {
        text: t("expense_form.other_month.text", {
          day: formatShortDate(saved.date, today, i18n.language),
        }),
      }),
      action: { label: t("expense_form.undo.action"), onClick: () => void undo() },
    });
  };
}
