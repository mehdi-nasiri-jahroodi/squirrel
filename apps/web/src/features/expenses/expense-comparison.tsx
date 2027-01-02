import type { Household } from "@squirrel/api-client";
import { formatMoney, formatShortDate, useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Expense } from "@squirrel/schemas";
import { Card, SectionHeader, SummaryList } from "@squirrel/ui";
import { addUnlisted } from "./expense-form-values";
import { useCategoryLook } from "./use-category-look";

function useDescribeExpense(home: Household, today: CalendarDate) {
  const { t, i18n } = useTranslation();
  const describeCategory = useCategoryLook();

  return (expense: Expense) => {
    const { members, categories } = addUnlisted(home, expense, t("expense_form.unlisted.label"));
    const findName = (id: string) => members.find((member) => member.id === id)?.displayName ?? "";
    const category = categories.find(({ id }) => id === expense.categoryId);
    const amount = formatMoney(expense, i18n.language);
    const note = expense.description;
    const row = (label: string, text: string, compared: unknown) => ({
      label,
      value: <bdi>{text}</bdi>,
      compared,
      earlierText: t("expense_change.earlier.text", { value: text }),
    });
    return [
      row(t("expense_form.amount.label"), amount, expense.amountMinor),
      row(t("expense_form.category.label"), describeCategory(category).label, expense.categoryId),
      row(
        t("expense_form.date.label"),
        formatShortDate(expense.date, today, i18n.language),
        expense.date,
      ),
      row(t("expense_form.paid_by.label"), findName(expense.paidBy), expense.paidBy),
      row(
        t("expense_form.for_whom.label"),
        expense.forWhom ? findName(expense.forWhom) : t("expense_form.everyone.label"),
        expense.forWhom,
      ),
      {
        ...row(t("expense_form.note.label"), note ?? t("expense_change.no_note.label"), note),
        ...(note === null && { earlierText: t("expense_change.earlier_note.text") }),
      },
    ];
  };
}

type VersionsProps = {
  home: Household;
  today: CalendarDate;
  // As it is now, after someone else changed it.
  saved: Expense;
};

// Two versions to choose from, with only what differs.
export function ExpenseComparison({ home, today, saved, mine }: VersionsProps & { mine: Expense }) {
  const { t } = useTranslation();
  const describe = useDescribeExpense(home, today);
  const [ofSaved, ofMine] = [describe(saved), describe(mine)];
  const isDifferent = (_row: unknown, index: number) =>
    ofSaved[index]?.compared !== ofMine[index]?.compared;

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Card>
        <SectionHeader level={3} title={t("expense_change.saved_now.title")} />
        <SummaryList rows={ofSaved.filter(isDifferent)} />
      </Card>
      <Card>
        <SectionHeader level={3} title={t("expense_change.your_change.title")} />
        <SummaryList rows={ofMine.filter(isDifferent)} />
      </Card>
    </div>
  );
}

// The whole expense that would be deleted. One card, because there is no version to choose: what
// was there before is only a remark beside the new value.
export function ChangedExpense({ home, today, saved, seen }: VersionsProps & { seen: Expense }) {
  const { t } = useTranslation();
  const describe = useDescribeExpense(home, today);
  const earlier = describe(seen);
  const rows = describe(saved).map(({ label, value, compared }, index) => {
    const before = earlier[index];
    if (!before || before.compared === compared) return { label, value };
    return {
      label,
      value: (
        <>
          {value}
          <span className="block text-sm text-text-muted">{before.earlierText}</span>
        </>
      ),
    };
  });

  return (
    <Card>
      <SectionHeader level={3} title={t("expense_change.saved_now.title")} />
      <SummaryList rows={rows} />
    </Card>
  );
}
