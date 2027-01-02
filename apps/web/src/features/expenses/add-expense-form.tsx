import type { Household } from "@squirrel/api-client";
import { rankCategories } from "@squirrel/core";
import { useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { Button, type OverlayProps, ResponsiveOverlay } from "@squirrel/ui";
import { useId, useState } from "react";
import { readDeviceTimeZone } from "../../shared/device-time-zone";
import { useToday } from "../../shared/use-today";
import { ExpenseFields } from "./expense-fields";
import { emptyValues, refundValuesOf } from "./expense-form-values";
import { useExpenseForm } from "./use-expense-form";
import { useSaveFailureText } from "./use-save-failure-text";

type AddExpenseFormProps = {
  home: Household;
  // The expense that money comes back for. Leave it out for a new expense.
  refundOf?: Expense | undefined;
  shell: OverlayProps;
};

// For a new expense, also for a refund. The original of a refund stays as it is.
export function AddExpenseForm({ home, refundOf, shell }: AddExpenseFormProps) {
  const { t, i18n } = useTranslation();
  const formId = useId();
  // On this device, and not in the time zone of the home: the day a person means when they pay.
  const today = useToday(readDeviceTimeZone());
  // As they were on opening, so no button moves away from under a finger.
  const [categories] = useState(() => rankCategories(home.categories));
  function readStart() {
    return refundOf
      ? refundValuesOf(refundOf, home, today, i18n.language)
      : emptyValues(home, today);
  }
  const currency = refundOf?.currency ?? home.displayCurrency;
  const { form, entryId, isLocked, isUnclear, close, saveAndAddAnother } = useExpenseForm({
    home,
    start: readStart,
    currency,
    isOpen: shell.isOpen,
    onClose: shell.onClose,
  });
  const describeFailure = useSaveFailureText();

  const actions = isUnclear ? (
    <>
      <Button size="large" variant="tonal" onClick={close}>
        {t("expense_form.close.action")}
      </Button>
      <form.SaveButton formId={formId}>{t("expense_form.try_again.action")}</form.SaveButton>
    </>
  ) : (
    <>
      {!refundOf && (
        <div className="hidden md:grid">
          {/* Not a second submit button: Enter would press the first one it finds. */}
          <Button
            size="large"
            variant="tonal"
            form={formId}
            onClick={(event) => saveAndAddAnother(event.currentTarget.form)}
          >
            {t("expense_form.add_another.action")}
          </Button>
        </div>
      )}
      <form.SaveButton formId={formId}>{t("expense_form.save.action")}</form.SaveButton>
    </>
  );

  return (
    <form.AppForm>
      <ResponsiveOverlay {...shell} onClose={close} actions={actions}>
        <form.Form id={formId} isLocked={isLocked} describeFailure={describeFailure}>
          <ExpenseFields
            form={form}
            home={home}
            categories={categories}
            currency={currency}
            today={today}
            amountKey={entryId}
            isFilled={refundOf !== undefined}
          />
        </form.Form>
      </ResponsiveOverlay>
    </form.AppForm>
  );
}
