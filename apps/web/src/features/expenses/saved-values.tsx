import type { Household } from "@squirrel/api-client";
import { formatMoney, formatShortDate, useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Expense } from "@squirrel/schemas";
import { Card, SummaryList } from "@squirrel/ui";
import { useEffect, useRef } from "react";
import { useCategoryLook } from "./use-category-look";

type SavedValuesProps = { saved: Expense; home: Household; today: CalendarDate };

// Above the form, when something else is saved than what was typed.
export function SavedValues({ saved, home, today }: SavedValuesProps) {
  const { t, i18n } = useTranslation();
  const describeCategory = useCategoryLook();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []);

  const findName = (memberId: string) =>
    home.members.find(({ id }) => id === memberId)?.displayName ?? "";
  const category = home.categories.find(({ id }) => id === saved.categoryId);
  // Nobody has changed it, so it is the first try of this form, whose answer was lost.
  const isFirstTry = saved.version === 1;

  return (
    <div ref={box} role="alert" tabIndex={-1} className="focus-ring rounded-xl">
      <Card variant="tint">
        <p className="font-bold">
          {isFirstTry ? t("expense_form.first_try.title") : t("expense_form.changed.title")}
        </p>
        <p className="text-sm">{t("expense_form.saved_values.text")}</p>
        <SummaryList
          rows={[
            { label: t("expense_form.amount.label"), value: formatMoney(saved, i18n.language) },
            { label: t("expense_form.category.label"), value: describeCategory(category).label },
            {
              label: t("expense_form.date.label"),
              value:
                saved.date === today
                  ? t("expenses.today.label")
                  : formatShortDate(saved.date, today, i18n.language),
            },
            { label: t("expense_form.paid_by.label"), value: findName(saved.paidBy) },
            {
              label: t("expense_form.for_whom.label"),
              value: saved.forWhom ? findName(saved.forWhom) : t("expense_form.everyone.label"),
            },
            ...(saved.description
              ? [
                  {
                    label: t("expense_form.note.label"),
                    value: <span className="wrap-anywhere">{saved.description}</span>,
                  },
                ]
              : []),
          ]}
        />
      </Card>
    </div>
  );
}
