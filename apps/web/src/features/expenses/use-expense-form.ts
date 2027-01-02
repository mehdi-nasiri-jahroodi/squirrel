import {
  type Household,
  UnclearSaveError,
  useAddExpense,
  useReloadHome,
} from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Expense, NewExpense } from "@squirrel/schemas";
import { useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { expenseFormSchema } from "./expense-form-schema";
import { emptyValues, refundValuesOf } from "./expense-form-values";
import { useClosedFormMessages } from "./use-closed-form-messages";
import { useSavedMessage } from "./use-saved-message";
import { useSending } from "./use-sending";

function useOpenExpenses(householdId: string) {
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const target = { to: "/homes/$householdId/expenses", params: { householdId } } as const;
  // Someone who is there already keeps the month they look at.
  return () => {
    if (!matchRoute(target)) void navigate(target);
  };
}

type ExpenseFormSettings = {
  home: Household;
  refundOf: Expense | undefined;
  today: CalendarDate;
  isOpen: boolean;
  onClose: () => void;
};

export function useExpenseForm({ home, refundOf, today, isOpen, onClose }: ExpenseFormSettings) {
  const { i18n } = useTranslation();
  // One new expense. The ID stays the same for every try, so it is saved only once.
  const [entry, setEntry] = useState(() => ({
    id: crypto.randomUUID(),
    values: refundOf
      ? refundValuesOf(refundOf, home, today, i18n.language)
      : emptyValues(home, today),
  }));
  const { sending, unclear, isLocked, isStillOpen, send, unlock } = useSending<NewExpense>(isOpen);
  const addsAnother = useRef(false);
  const { mutateAsync: addExpense } = useAddExpense(home.id);
  const reloadHome = useReloadHome(home.id);
  const sayItIsSaved = useSavedMessage(home);
  const { sayItMayBeSaved, sayItIsNotSaved } = useClosedFormMessages();
  const openExpenses = useOpenExpenses(home.id);
  const schema = expenseFormSchema(refundOf?.currency ?? home.displayCurrency);

  const form = useAppForm({
    defaultValues: entry.values,
    validationLogic: checkOnSave,
    validators: { onDynamic: schema },
    onSubmitInvalid: () => {
      addsAnother.current = false;
    },
    onSubmit: async ({ value, formApi }) => {
      const staysOpen = addsAnother.current;
      addsAnother.current = false;
      const expense = unclear ?? { id: entry.id, ...schema.parse(value) };
      let saved: Expense;
      try {
        saved = await send(expense, () => addExpense({ expense, mayBeSaved: unclear !== null }));
      } catch (cause) {
        const isUnclear = cause instanceof UnclearSaveError;
        if (!isStillOpen.current) return isUnclear ? sayItMayBeSaved() : sayItIsNotSaved(cause);

        // "Try again" goes on like the button that was pressed first.
        addsAnother.current = isUnclear && staysOpen;
        throw cause;
      }

      sayItIsSaved(saved);
      if (!isStillOpen.current) return;
      // It stays locked while it disappears, so nothing can be typed or sent in that moment.
      if (!staysOpen) {
        openExpenses();
        onClose();
        return;
      }
      const next = { id: crypto.randomUUID(), values: emptyValues(home, value.date) };
      unlock();
      setEntry(next);
      formApi.reset(next.values);
    },
  });

  return {
    form,
    entryId: entry.id,
    isLocked,
    isUnclear: unclear !== null,
    close: () => {
      // While it is saving, the answer that is still to come says what happened.
      if (unclear && !sending) {
        sayItMayBeSaved();
        reloadHome();
      }
      onClose();
    },
    saveAndAddAnother: (element: HTMLFormElement | null) => {
      if (form.state.isSubmitting) return;
      addsAnother.current = true;
      element?.requestSubmit();
    },
  };
}

export type ExpenseFormApi = ReturnType<typeof useExpenseForm>["form"];
