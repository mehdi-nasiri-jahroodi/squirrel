import {
  type Household,
  UnclearSaveError,
  useAddExpense,
  useReloadHome,
} from "@squirrel/api-client";
import type { CalendarDate, Expense, NewExpense } from "@squirrel/schemas";
import { useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { EVERYONE, expenseFormSchema, type ExpenseFormValues } from "./expense-form-schema";
import { useClosedFormMessages } from "./use-closed-form-messages";
import { useSavedMessage } from "./use-saved-message";

// One new expense. The ID stays the same for every try, so it is saved only once.
function startEntry(home: Household, date: CalendarDate) {
  const values: ExpenseFormValues = {
    amount: "",
    categoryId: "",
    date,
    paidBy: home.members.find(({ isMe }) => isMe)?.id ?? "",
    forWhom: EVERYONE,
    note: "",
    isRefund: false,
  };
  return { id: crypto.randomUUID(), values };
}

function useOpenExpenses(householdId: string) {
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const target = { to: "/homes/$householdId/expenses", params: { householdId } } as const;
  // Someone who is there already keeps the month they look at.
  return () => {
    if (!matchRoute(target)) void navigate(target);
  };
}

// False as soon as the form was closed, also while it is still saving.
function useIsStillOpen(isOpen: boolean) {
  const isStillOpen = useRef(false);
  useEffect(() => {
    isStillOpen.current = isOpen;
    return () => {
      isStillOpen.current = false;
    };
  }, [isOpen]);
  return isStillOpen;
}

type ExpenseFormSettings = {
  home: Household;
  today: CalendarDate;
  isOpen: boolean;
  onClose: () => void;
};

export function useExpenseForm({ home, today, isOpen, onClose }: ExpenseFormSettings) {
  const [entry, setEntry] = useState(() => startEntry(home, today));
  const [isSaving, setIsSaving] = useState(false);
  // What was sent without a clear answer. It may be saved, so only exactly this is sent again.
  const [unclear, setUnclear] = useState<NewExpense | null>(null);
  const addsAnother = useRef(false);
  const isStillOpen = useIsStillOpen(isOpen);
  const { mutateAsync: addExpense } = useAddExpense(home.id);
  const reloadHome = useReloadHome(home.id);
  const sayItIsSaved = useSavedMessage(home);
  const { sayItMayBeSaved, sayItIsNotSaved } = useClosedFormMessages();
  const openExpenses = useOpenExpenses(home.id);
  const schema = expenseFormSchema(home.displayCurrency);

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
      setIsSaving(true);
      try {
        saved = await addExpense({ expense, mayBeSaved: unclear !== null });
      } catch (cause) {
        const isUnclear = cause instanceof UnclearSaveError;
        if (!isStillOpen.current) return isUnclear ? sayItMayBeSaved() : sayItIsNotSaved(cause);

        setIsSaving(false);
        setUnclear(isUnclear ? expense : null);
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
      const next = startEntry(home, value.date);
      setIsSaving(false);
      setUnclear(null);
      setEntry(next);
      formApi.reset(next.values);
    },
  });

  return {
    form,
    entryId: entry.id,
    isLocked: isSaving || unclear !== null,
    isUnclear: unclear !== null,
    close: () => {
      // While it is saving, the answer that is still to come says what happened.
      if (unclear && !isSaving) {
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
