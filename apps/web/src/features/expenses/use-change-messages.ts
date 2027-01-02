import {
  EditConflictError,
  type Household,
  RequestError,
  UnclearSaveError,
  useRestoreExpense,
} from "@squirrel/api-client";
import { formatMoney, useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { useToast } from "@squirrel/ui";
import { useErrorText } from "../../shared/use-error-text";
import { useSavedText, useWhereabouts } from "./use-saved-message";
import { useUndo } from "./use-undo";

export type ChangeAction = "save" | "delete";

// Another person deleted it, or the whole home is gone.
export const isGone = (cause: unknown) =>
  cause instanceof RequestError && ["expense_deleted", "expense_not_found"].includes(cause.code);

// The messages about an existing expense, for the time when its form is closed.
export function useChangeMessages(home: Household) {
  const { t, i18n } = useTranslation();
  const showToast = useToast();
  const readErrorText = useErrorText();
  const readSavedText = useSavedText(home);
  const describeWhereabouts = useWhereabouts(home);
  const undo = useUndo();
  const { mutateAsync: restoreExpense } = useRestoreExpense(home.id);

  const sayItMayBeDone = (action: ChangeAction) =>
    showToast({
      title: t(`expense_change.${action}_maybe.title`),
      text: t(`expense_change.${action}_maybe.text`),
    });

  return {
    sayItIsSaved: (saved: Expense) => showToast(readSavedText(saved)),

    // With the version after deleting, which "Undo" needs.
    sayItIsDeleted: (deleted: Expense) => {
      const amount = formatMoney(deleted, i18n.language);
      showToast({
        title: t("expense_change.deleted.text", { amount }),
        action: undo({
          request: (mayBeSaved) => restoreExpense({ expense: deleted, mayBeSaved }),
          describeDone: () => ({
            title: t("expense_change.restored.text", { amount }),
            ...describeWhereabouts(deleted),
          }),
          unclearText: t("expense_change.restore_unclear.title", { amount }),
          tooLate: { code: "expense_deleted", text: t("expense_change.restore.error") },
        }),
      });
    },

    sayItMayBeDone,

    sayItFailed: (action: ChangeAction, cause: unknown) => {
      if (cause instanceof UnclearSaveError) return sayItMayBeDone(action);
      const text = readErrorText(cause);
      if (isGone(cause) && text) return showToast({ title: text });
      if (cause instanceof EditConflictError) {
        return showToast({
          title: t("expense_change.changed.title"),
          text: t(`expense_change.changed_${action}.text`),
        });
      }
      showToast({ title: t(`expense_change.${action}_not_done.title`), ...(text && { text }) });
    },
  };
}
