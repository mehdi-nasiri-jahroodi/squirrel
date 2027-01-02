import {
  type Household,
  RequestError,
  useAddExpense,
  useChangeExpense,
} from "@squirrel/api-client";
import { formatMoney, useTranslation } from "@squirrel/i18n";
import { type CalendarDate, type Expense, expenseSchema } from "@squirrel/schemas";
import { useToast } from "@squirrel/ui";
import { useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { EVERYONE, expenseFormSchema, type ExpenseFormValues } from "./expense-form-schema";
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

// What is saved now, if that is why saving was refused.
function readCurrent(cause: unknown) {
  if (!(cause instanceof RequestError) || cause.code !== "edit_conflict") return undefined;
  return expenseSchema.safeParse(cause.details).data;
}

const isDeletedSince = (cause: unknown) =>
  cause instanceof RequestError && cause.code === "expense_deleted";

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
  // Something else is saved under this ID than what was typed. The person decides which one stays.
  const [current, setCurrent] = useState<Expense | null>(null);
  // Someone deleted it while the person was deciding. Then there is nothing left to keep or change.
  const [isDeleted, setIsDeleted] = useState(false);
  const addsAnother = useRef(false);
  const isStillOpen = useIsStillOpen(isOpen);
  const { mutateAsync: addExpense } = useAddExpense(home.id);
  const { mutateAsync: changeExpense } = useChangeExpense(home.id);
  const { t, i18n } = useTranslation();
  const showToast = useToast();
  const sayItIsSaved = useSavedMessage(home);
  const openExpenses = useOpenExpenses(home.id);
  const schema = expenseFormSchema(home.displayCurrency);

  function finish(saved: Expense) {
    sayItIsSaved(saved);
    if (!isStillOpen.current) return;
    openExpenses();
    onClose();
  }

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
      const sent = { id: entry.id, ...schema.parse(value) };
      let saved: Expense;
      try {
        saved = current
          ? await changeExpense({ ...sent, version: current.version })
          : await addExpense(sent);
      } catch (cause) {
        if (isDeletedSince(cause)) setIsDeleted(true);
        const found = readCurrent(cause);
        if (!found) throw cause;
        if (isStillOpen.current) setCurrent(found);
        // Nobody can be asked any more, but they must not believe that their correction is saved.
        else {
          const amount = formatMoney(found, i18n.language);
          showToast({ title: t("expense_form.not_corrected.error", { amount }) });
        }
        return;
      }
      if (!staysOpen) return finish(saved);

      sayItIsSaved(saved);
      const next = startEntry(home, value.date);
      setEntry(next);
      formApi.reset(next.values);
    },
  });

  return {
    form,
    entryId: entry.id,
    current,
    isDeleted,
    keepCurrent: () => {
      // "Save mine" is on its way and would still replace it.
      if (current && !form.state.isSubmitting) finish(current);
    },
    saveAndAddAnother: (element: HTMLFormElement | null) => {
      if (form.state.isSubmitting) return;
      addsAnother.current = true;
      element?.requestSubmit();
    },
  };
}

export type ExpenseFormApi = ReturnType<typeof useExpenseForm>["form"];
