import type { Household } from "@squirrel/api-client";
import { groupByDay } from "@squirrel/core";
import { formatCalendarDate, useTranslation } from "@squirrel/i18n";
import type { CalendarDate, Expense } from "@squirrel/schemas";
import { Amount, ListGroup, ListRow, SectionHeader } from "@squirrel/ui";
import { useCategoryLook } from "./use-category-look";

type ExpenseRowProps = { expense: Expense; home: Household; onOpen: () => void };

function ExpenseRow({ expense, home, onOpen }: ExpenseRowProps) {
  const { t } = useTranslation();
  const describeCategory = useCategoryLook();
  const category = home.categories.find(({ id }) => id === expense.categoryId);
  // Someone who was added a moment ago can be missing until the home loads again.
  const payer = home.members.find(({ id }) => id === expense.paidBy)?.displayName;
  const note = expense.description;
  const { label, icon } = describeCategory(category);

  return (
    <ListRow
      icon={icon}
      title={label}
      help={payer && note ? t("expenses.row.text", { payer, note }) : (payer ?? note ?? "")}
      value={<Amount money={expense} />}
      onClick={onOpen}
    />
  );
}

type ExpenseListProps = {
  expenses: Expense[];
  home: Household;
  today: CalendarDate;
  // The page names the day and its total already.
  isOneDay: boolean;
  onOpen: (expense: Expense) => void;
};

export function ExpenseList({ expenses, home, today, isOneDay, onOpen }: ExpenseListProps) {
  const { t, i18n } = useTranslation();
  const currency = home.displayCurrency;

  return groupByDay(currency, expenses).map(({ date, expenses: ofDay, totalMinor }) => (
    <section key={date} className="grid gap-1">
      {!isOneDay && (
        <SectionHeader
          title={
            date === today ? t("expenses.today.label") : formatCalendarDate(date, i18n.language)
          }
          value={<Amount money={{ amountMinor: totalMinor, currency }} />}
        />
      )}
      <ListGroup>
        {ofDay.map((expense) => (
          <ExpenseRow
            key={expense.id}
            expense={expense}
            home={home}
            onOpen={() => onOpen(expense)}
          />
        ))}
      </ListGroup>
    </section>
  ));
}
