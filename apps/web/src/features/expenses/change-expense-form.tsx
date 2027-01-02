import { type Household, UnclearSaveError } from "@squirrel/api-client";
import { rankCategories } from "@squirrel/core";
import { useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { Button, type OverlayProps, ResponsiveOverlay } from "@squirrel/ui";
import { useId, useState } from "react";
import { readDeviceTimeZone } from "../../shared/device-time-zone";
import { useErrorText } from "../../shared/use-error-text";
import { useToday } from "../../shared/use-today";
import { ChangedExpense, ExpenseComparison } from "./expense-comparison";
import { ExpenseFields } from "./expense-fields";
import { addUnlisted } from "./expense-form-values";
import { needsAMinute } from "./needs-a-minute";
import { useChangeForm } from "./use-change-form";
import { isGone } from "./use-change-messages";

type ChangeForm = ReturnType<typeof useChangeForm>;

function useDescribeFailure({ failure, current }: ChangeForm) {
  const { t } = useTranslation();
  const readErrorText = useErrorText();

  return (cause: unknown) => {
    const action = failure?.action ?? "save";
    if (current) {
      return t(
        action === "save" ? "expense_change.changed.error" : "expense_change.changed_delete.error",
      );
    }
    if (isGone(cause)) return t("expense_change.deleted.error");
    if (!(cause instanceof UnclearSaveError)) return readErrorText(cause);
    return needsAMinute(cause)
      ? t(`expense_change.${action}_unclear_wait.error`)
      : t(`expense_change.${action}_unclear.error`);
  };
}

type ChangeActionsProps = {
  changing: ChangeForm;
  formId: string;
  // Leave it out for a refund, which has none of its own.
  onRefund: (() => void) | undefined;
};

// The buttons at the end, which always fit what is known about the expense.
function ChangeActions({ changing, formId, onRefund }: ChangeActionsProps) {
  const { t } = useTranslation();
  const { form, failure, current, isChanged, sending, unclear, close, remove, tryAgain } = changing;
  const isSending = sending !== undefined;

  if (current) {
    const isDeleting = failure?.action === "delete";
    return (
      <>
        <Button size="large" variant="tonal" disabled={isSending} onClick={close}>
          {t(
            isDeleting ? "expense_change.keep_expense.action" : "expense_change.keep_saved.action",
          )}
        </Button>
        {isDeleting ? (
          <Button size="large" variant="destructive" isLoading={isSending} onClick={remove}>
            {t("expense_change.delete_expense.action")}
          </Button>
        ) : (
          <form.SaveButton formId={formId}>
            {t("expense_change.save_my_change.action")}
          </form.SaveButton>
        )}
      </>
    );
  }
  const closeButton = (
    <Button size="large" variant="tonal" onClick={close}>
      {t("expense_form.close.action")}
    </Button>
  );
  if (isGone(failure?.cause)) return closeButton;
  if (unclear) {
    return (
      <>
        {closeButton}
        <Button size="large" isLoading={isSending} onClick={tryAgain}>
          {t("expense_form.try_again.action")}
        </Button>
      </>
    );
  }
  if (sending === "delete") {
    return (
      <Button size="large" variant="tonal" isLoading>
        {t("expense_change.deleting.label")}
      </Button>
    );
  }
  return (
    <>
      {/* Here and not at the end of the fields, where a phone shows them only after scrolling. */}
      <div className="-my-1 flex min-w-full flex-wrap justify-center gap-2">
        {onRefund && (
          // It opens another form, and what was typed here would be lost.
          <Button variant="text" icon="undo" disabled={isSending || isChanged} onClick={onRefund}>
            {t("expense_form.add_refund.action")}
          </Button>
        )}
        <Button variant="text" icon="delete" disabled={isSending} onClick={remove}>
          {t("expense_change.delete.action")}
        </Button>
      </div>
      <form.SaveButton formId={formId}>{t("expense_form.save.action")}</form.SaveButton>
    </>
  );
}

type ChangeExpenseFormProps = {
  home: Household;
  expense: Expense;
  shell: OverlayProps;
  onRefund: (expense: Expense) => void;
};

export function ChangeExpenseForm({ home, expense, shell, onRefund }: ChangeExpenseFormProps) {
  const { t } = useTranslation();
  const formId = useId();
  const today = useToday(readDeviceTimeZone());
  const ownHome = addUnlisted(home, expense, t("expense_form.unlisted.label"));
  // As they were on opening, so no button moves away from under a finger.
  const [categories] = useState(() => rankCategories(ownHome.categories));
  const { isOpen, onClose } = shell;
  const changing = useChangeForm({ home, expense, isOpen, onClose });
  const { form, seen, failure, current, isLocked } = changing;
  const describeFailure = useDescribeFailure(changing);

  function renderContent() {
    if (isGone(failure?.cause)) return null;
    if (current && failure) {
      const versions = { home, today, saved: current };
      return failure.action === "save" ? (
        <ExpenseComparison {...versions} mine={failure.expense} />
      ) : (
        <ChangedExpense {...versions} seen={failure.expense} />
      );
    }
    return (
      <ExpenseFields
        form={form}
        home={ownHome}
        categories={categories}
        currency={expense.currency}
        today={today}
        isFilled
      />
    );
  }

  return (
    <form.AppForm>
      <ResponsiveOverlay
        {...shell}
        onClose={changing.close}
        actions={
          <ChangeActions
            changing={changing}
            formId={formId}
            onRefund={seen.amountMinor > 0 ? () => onRefund(seen) : undefined}
          />
        }
      >
        <form.Form
          id={formId}
          isLocked={isLocked}
          otherFailure={failure?.cause}
          describeFailure={describeFailure}
        >
          {renderContent()}
        </form.Form>
      </ResponsiveOverlay>
    </form.AppForm>
  );
}
