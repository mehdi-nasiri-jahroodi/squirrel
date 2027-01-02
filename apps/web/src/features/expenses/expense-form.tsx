import {
  type Household,
  type Me,
  UnclearSaveError,
  useHousehold,
  useMe,
} from "@squirrel/api-client";
import { rankCategories } from "@squirrel/core";
import { useTranslation } from "@squirrel/i18n";
import { Button, type OverlayProps, ResponsiveOverlay } from "@squirrel/ui";
import { useId, useState } from "react";
import { readDeviceTimeZone } from "../../shared/device-time-zone";
import { useOpening } from "../../shared/form/use-opening";
import { LoadState } from "../../shared/load-state";
import { useErrorText } from "../../shared/use-error-text";
import { useToday } from "../../shared/use-today";
import { CategoryChoice } from "./category-choice";
import { ExpenseDetails } from "./expense-details";
import { useExpenseForm } from "./use-expense-form";

type ExpenseFormProps = {
  home: Me["households"][number];
  isOpen: boolean;
  onClose: () => void;
};

// Full screen on a phone and a dialog on the web.
export function ExpenseForm({ home: { id, name }, isOpen, onClose }: ExpenseFormProps) {
  const { t } = useTranslation();
  const { opening, close } = useOpening(isOpen, onClose);
  const home = useHousehold(id);
  const hasSeveralHomes = (useMe().data?.households.length ?? 0) > 1;
  const shell = {
    isOpen,
    onClose: close,
    title: t("expense_form.add.title"),
    // So nobody adds an expense to the wrong one.
    description: hasSeveralHomes ? t("expense_form.home.text", { home: name }) : undefined,
  };

  if (home.data) return <LoadedExpenseForm key={opening} home={home.data} shell={shell} />;
  return (
    <ResponsiveOverlay {...shell}>
      <LoadState errorText={t("expense_form.page.error")} load={home} />
    </ResponsiveOverlay>
  );
}

// Trying again at once would only fail again.
const NEEDS_A_MINUTE = ["too_many_requests", "service_busy"];

type LoadedExpenseFormProps = { home: Household; shell: OverlayProps };

function LoadedExpenseForm({ home, shell }: LoadedExpenseFormProps) {
  const { t } = useTranslation();
  const formId = useId();
  // On this device, and not in the time zone of the home: the day a person means when they pay.
  const today = useToday(readDeviceTimeZone());
  // As they were on opening, so no button moves away from under a finger.
  const [categories] = useState(() => rankCategories(home.categories));
  const { form, entryId, isLocked, isUnclear, close, saveAndAddAnother } = useExpenseForm({
    home,
    today,
    isOpen: shell.isOpen,
    onClose: shell.onClose,
  });
  const readErrorText = useErrorText();
  function describeFailure(cause: unknown) {
    if (!(cause instanceof UnclearSaveError)) return readErrorText(cause);
    return NEEDS_A_MINUTE.includes(cause.code)
      ? t("expense_form.unclear_wait.error")
      : t("expense_form.unclear.error");
  }

  const actions = isUnclear ? (
    <>
      <Button size="large" variant="tonal" onClick={close}>
        {t("expense_form.close.action")}
      </Button>
      <form.SaveButton formId={formId}>{t("expense_form.try_again.action")}</form.SaveButton>
    </>
  ) : (
    <>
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
      <form.SaveButton formId={formId}>{t("expense_form.save.action")}</form.SaveButton>
    </>
  );

  return (
    <form.AppForm>
      <ResponsiveOverlay {...shell} onClose={close} actions={actions}>
        <form.Form id={formId} isLocked={isLocked} describeFailure={describeFailure}>
          <div className="py-3">
            {/* With a key, so the next expense starts in this field again. */}
            <form.AppField key={entryId} name="amount">
              {(field) => (
                <field.AmountInput
                  label={t("expense_form.amount.label")}
                  currency={home.displayCurrency}
                  autoFocus
                />
              )}
            </form.AppField>
          </div>
          <form.AppField name="categoryId">
            {(field) => (
              <field.Group label={t("expense_form.category.label")}>
                <CategoryChoice
                  categories={categories}
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              </field.Group>
            )}
          </form.AppField>
          <ExpenseDetails form={form} home={home} today={today} />
        </form.Form>
      </ResponsiveOverlay>
    </form.AppForm>
  );
}
