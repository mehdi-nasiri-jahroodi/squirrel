import {
  EditConflictError,
  type Household,
  useChangeExpense,
  useDeleteExpense,
  useReloadHome,
} from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { evaluate, useSelector } from "@tanstack/react-form";
import { useState } from "react";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { expenseFormSchema } from "./expense-form-schema";
import { hasSameContent, valuesOf } from "./expense-form-values";
import { type ChangeAction, useChangeMessages } from "./use-change-messages";
import { useSending } from "./use-sending";

// To save: the whole form. To delete: the expense as the person has seen it.
type Sent = { action: ChangeAction; expense: Expense };

type ChangeFormSettings = {
  home: Household;
  // As it was in the list when it was opened.
  expense: Expense;
  isOpen: boolean;
  onClose: () => void;
};

// Changing or deleting one expense. After a lost answer, only exactly the same is sent again. When
// someone else was faster, the person decides, and then the version they have seen is sent.
export function useChangeForm({ home, expense, isOpen, onClose }: ChangeFormSettings) {
  const { i18n } = useTranslation();
  const [values, setValues] = useState(() => valuesOf(expense, i18n.language));
  const [seen, setSeen] = useState(expense);
  const [failure, setFailure] = useState<(Sent & { cause: unknown }) | null>(null);
  const { sending, unclear, isLocked, isStillOpen, send } = useSending<Sent>(isOpen);
  const { mutateAsync: changeExpense } = useChangeExpense(home.id);
  const { mutateAsync: deleteExpense } = useDeleteExpense(home.id);
  const reloadHome = useReloadHome(home.id);
  const { sayItIsSaved, sayItIsDeleted, sayItMayBeDone, sayItFailed } = useChangeMessages(home);
  const schema = expenseFormSchema(expense.currency);

  async function run(sent: Sent, mayBeSaved: boolean): Promise<void> {
    const { action } = sent;
    const request = { expense: sent.expense, mayBeSaved };
    try {
      if (action === "save") sayItIsSaved(await send(sent, () => changeExpense(request)));
      else {
        const { version } = await send(sent, () => deleteExpense(request));
        sayItIsDeleted({ ...sent.expense, version });
      }
    } catch (cause) {
      const current = cause instanceof EditConflictError ? cause.current : null;
      // Changed and changed back, or deleted and brought back: it is still what the person saw.
      if (current && action === "delete" && hasSameContent(current, sent.expense)) {
        return run({ action, expense: current }, false);
      }
      if (!isStillOpen.current) return sayItFailed(action, cause);

      if (current) setSeen(current);
      // The old values must not come back with the new version: "Save" would undo the other change.
      if (current && action === "delete") {
        const currentValues = valuesOf(current, i18n.language);
        setValues(currentValues);
        form.reset(currentValues);
      }
      setFailure({ ...sent, cause });
      return;
    }
    if (isStillOpen.current) onClose();
  }

  const form = useAppForm({
    defaultValues: values,
    validationLogic: checkOnSave,
    validators: { onDynamic: schema },
    onSubmitInvalid: () => setFailure(null),
    onSubmit: async ({ value }) => {
      if (isLocked) return;
      const changed = { ...schema.parse(value), id: expense.id, version: seen.version };
      // Saving the same again would only disturb someone else who is changing it.
      if (hasSameContent(changed, seen)) onClose();
      else await run({ action: "save", expense: changed }, false);
    },
  });

  const isChanged = useSelector(form.store, (state) => !evaluate(state.values, values));

  return {
    form,
    seen,
    // Something is typed that is not saved yet.
    isChanged,
    failure,
    sending: sending?.action,
    unclear: unclear?.action,
    isLocked,
    // As it is now, after someone else changed it.
    current: failure?.cause instanceof EditConflictError ? failure.cause.current : null,
    remove: () => {
      if (isLocked || form.state.isSubmitting) return;
      void run({ action: "delete", expense: seen }, false);
    },
    tryAgain: () => {
      if (unclear && !sending) void run(unclear, true);
    },
    close: () => {
      // While it is sending, the answer that is still to come says what happened.
      if (unclear && !sending) {
        sayItMayBeDone(unclear.action);
        reloadHome();
      }
      onClose();
    },
  };
}
