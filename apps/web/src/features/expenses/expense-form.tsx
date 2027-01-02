import { type Me, useHousehold, useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { ResponsiveOverlay } from "@squirrel/ui";
import { useOpening } from "../../shared/form/use-opening";
import { LoadState } from "../../shared/load-state";
import { AddExpenseForm } from "./add-expense-form";
import { ChangeExpenseForm } from "./change-expense-form";

// What the form was opened for.
export type ExpenseFormPurpose =
  | { kind: "add" }
  | { kind: "change"; expense: Expense }
  // A new entry, filled in from the expense that money comes back for.
  | { kind: "refund"; expense: Expense };

type ExpenseFormProps = {
  home: Me["households"][number];
  purpose: ExpenseFormPurpose;
  isOpen: boolean;
  onClose: () => void;
  onRefund: (expense: Expense) => void;
};

// Full screen on a phone and a dialog on the web.
export function ExpenseForm({
  home: { id, name },
  purpose,
  isOpen,
  onClose,
  onRefund,
}: ExpenseFormProps) {
  const { t } = useTranslation();
  const { opening, close } = useOpening(isOpen, onClose);
  const home = useHousehold(id);
  const hasSeveralHomes = (useMe().data?.households.length ?? 0) > 1;
  const titles = {
    add: t("expense_form.add.title"),
    change: t("expense_change.form.title"),
    refund: t("expense_form.add_refund.title"),
  };
  const shell = {
    isOpen,
    onClose: close,
    title: titles[purpose.kind],
    // So nobody adds an expense to the wrong one.
    description: hasSeveralHomes ? t("expense_form.home.text", { home: name }) : undefined,
  };

  if (!home.data) {
    return (
      <ResponsiveOverlay {...shell}>
        <LoadState errorText={t("expense_form.page.error")} load={home} />
      </ResponsiveOverlay>
    );
  }
  if (purpose.kind === "change") {
    const { expense } = purpose;
    return (
      <ChangeExpenseForm
        key={opening}
        home={home.data}
        expense={expense}
        shell={shell}
        onRefund={onRefund}
      />
    );
  }
  return (
    <AddExpenseForm
      key={opening}
      home={home.data}
      refundOf={purpose.kind === "refund" ? purpose.expense : undefined}
      shell={shell}
    />
  );
}
