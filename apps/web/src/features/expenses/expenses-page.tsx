import { type Household, type Me, useExpenses, useHousehold, useMe } from "@squirrel/api-client";
import { budgetMonthPeriod, shiftMonth, sumAmounts } from "@squirrel/core";
import { formatMonth, useTranslation } from "@squirrel/i18n";
import type { BudgetMonth } from "@squirrel/schemas";
import {
  Amount,
  Button,
  EmptyState,
  IconButton,
  PageHeader,
  type PageHeaderProps,
} from "@squirrel/ui";
import { useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { HomeSwitcher } from "../../shared/home-switcher";
import { LoadState } from "../../shared/load-state";
import { useOpenHome } from "../../shared/open-home";
import { Page } from "../../shared/page";
import { useOpenExpenseForm } from "./expense-form-opener";
import { ExpenseList } from "./expense-list";
import { canOpenMonth } from "./open-month";
import { useOpenMonth } from "./use-open-month";

function ExpensesHeader(props: Pick<PageHeaderProps, "title" | "titleActions">) {
  const home = useOpenHome();
  const hasSeveralHomes = (useMe().data?.households.length ?? 0) > 1;
  if (!home || !hasSeveralHomes) return <PageHeader {...props} />;

  const above = {
    title: home.name,
    menu: (button: ReactElement) => <HomeSwitcher openHomeId={home.id} trigger={button} />,
  };
  return <PageHeader above={above} {...props} />;
}

type MonthArrowsProps = { month: BudgetMonth; home: Household };

function MonthArrows({ month, home }: MonthArrowsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const arrow = (next: BudgetMonth) => ({
    variant: "neutral" as const,
    disabled: !canOpenMonth(next, home.monthStartDay),
    onClick: () =>
      void navigate({
        to: "/homes/$householdId/expenses",
        params: { householdId: home.id },
        search: { month: next },
      }),
  });

  return (
    <div className="flex gap-2">
      <IconButton
        icon="chevron_left"
        label={t("expenses.previous_month.action")}
        {...arrow(shiftMonth(month, -1))}
      />
      <IconButton
        icon="chevron_right"
        label={t("expenses.next_month.action")}
        {...arrow(shiftMonth(month, 1))}
      />
    </div>
  );
}

function OneMonth({ home }: { home: Household }) {
  const { t, i18n } = useTranslation();
  const { today, thisMonth, month } = useOpenMonth(home);
  const { addExpense, changeExpense } = useOpenExpenseForm();
  const expenses = useExpenses(home.id, budgetMonthPeriod(month, home.monthStartDay));

  // The year matters only when it is another one.
  const isThisYear = month.slice(0, 4) === thisMonth.slice(0, 4);
  const monthInText = formatMonth(month, i18n.language, isThisYear ? "name" : "long");
  const currency = home.displayCurrency;

  return (
    <>
      <div className="grid gap-4 md:flex md:items-center md:justify-between">
        <ExpensesHeader
          title={
            <>
              {/* Short, so the arrows fit beside every month and stay in their place. */}
              <span className="md:hidden">
                {formatMonth(month, i18n.language, isThisYear ? "name" : "short")}
              </span>
              <span className="hidden md:inline">{formatMonth(month, i18n.language)}</span>
            </>
          }
          titleActions={<MonthArrows month={month} home={home} />}
        />
        {/* Always there, so screen readers say the new month after an arrow. */}
        <div aria-live="polite">
          {expenses.data && (
            <p className="flex items-center justify-between gap-4 md:grid md:justify-items-end md:gap-0">
              <span className="text-sm text-text-muted">
                {t("expenses.total.label", { month: monthInText })}
              </span>
              <Amount
                size="large"
                money={{ amountMinor: sumAmounts(currency, expenses.data), currency }}
              />
            </p>
          )}
        </div>
      </div>
      {!expenses.data && <LoadState errorText={t("expenses.page.error")} load={expenses} />}
      {expenses.data?.length === 0 && (
        <EmptyState
          icon="receipt_long"
          title={t("expenses.empty.title", { month: monthInText })}
          action={
            <Button icon="add" onClick={addExpense}>
              {t("expense_form.add.action")}
            </Button>
          }
        />
      )}
      {expenses.data && (
        <ExpenseList expenses={expenses.data} home={home} today={today} onOpen={changeExpense} />
      )}
    </>
  );
}

function ExpensesOfHome({ id }: Me["households"][number]) {
  const { t } = useTranslation();
  const home = useHousehold(id);
  if (home.data) return <OneMonth home={home.data} />;

  return (
    <>
      <ExpensesHeader title={t("expenses.header.title")} />
      <LoadState errorText={t("expenses.page.error")} load={home} />
    </>
  );
}

export function ExpensesPage() {
  const { t } = useTranslation();
  const home = useOpenHome();
  // For the moment between signing out and the sign-in page.
  if (!home) return null;

  return (
    // Without the month: a new title takes the focus, which would leave the arrows.
    <Page title={t("expenses.page.title", { home: home.name })} width="in_frame">
      <ExpensesOfHome {...home} />
    </Page>
  );
}
