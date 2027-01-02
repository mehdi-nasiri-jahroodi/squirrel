import type { Household } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Currency } from "@squirrel/schemas";
import { useSelector } from "@tanstack/react-form";
import { useState } from "react";
import { CategoryChoice } from "./category-choice";
import { ExpenseDetails } from "./expense-details";
import type { ExpenseFormApi } from "./use-expense-form";
import type { Category } from "./use-category-look";

type ExpenseFieldsProps = {
  form: ExpenseFormApi;
  home: Household;
  // The most used first.
  categories: readonly Category[];
  currency: Currency;
  today: CalendarDate;
  // With another key, the form starts in the amount again.
  amountKey?: string;
  // An empty form is ready to type. In a filled one, a phone would cover it with the keyboard.
  isFilled?: boolean;
};

// The same fields for a new expense, a refund and a change.
export function ExpenseFields({
  form,
  home,
  categories,
  currency,
  today,
  amountKey,
  isFilled = false,
}: ExpenseFieldsProps) {
  const { t } = useTranslation();
  const isRefund = useSelector(form.store, ({ values }) => values.isRefund);
  const [isDetailsOpen, setIsDetailsOpen] = useState(isFilled);

  return (
    <>
      <div className="py-3">
        <form.AppField key={amountKey} name="amount">
          {(field) => (
            <field.AmountInput
              label={t("expense_form.amount.label")}
              currency={currency}
              isRefund={isRefund}
              // The hint names the switch for money back, so it must be in view.
              onMinusRefused={() => setIsDetailsOpen(true)}
              autoFocus={!isFilled}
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
      <ExpenseDetails
        form={form}
        home={home}
        today={today}
        isOpened={isDetailsOpen}
        onOpen={() => setIsDetailsOpen(true)}
      />
    </>
  );
}
