import { type Household, type Me, useExpenses, useHousehold } from "@squirrel/api-client";
import { budgetMonthPeriod, sumAmounts } from "@squirrel/core";
import { formatCalendarDate, formatMonth, useTranslation } from "@squirrel/i18n";
import { Amount, Button, Chip, EmptyState } from "@squirrel/ui";
import { LoadState } from "../../shared/load-state";
import { useOpenHome } from "../../shared/open-home";
import { Page } from "../../shared/page";
import { useOpenExpenseForm } from "./expense-form-opener";
import { ExpenseList } from "./expense-list";
import { ExpensesHeader, PeriodHeader } from "./expenses-header";
import type { OpenMonth } from "./open-month";
import { useOpenMonth } from "./use-open-month";
import { useShowPeriod } from "./use-show-period";

// The words for the month or day shown.
function usePeriodTexts({ thisMonth, month, day }: OpenMonth) {
  const { t, i18n } = useTranslation();
  // The year matters only when it is another one.
  const isThisYear = month.slice(0, 4) === thisMonth.slice(0, 4);
  const monthInText = formatMonth(month, i18n.language, isThisYear ? "name" : "long");
  const showMonth = t("expenses.show_month.action", { month: monthInText });
  if (!day) {
    return {
      total: t("expenses.total.label", { month: monthInText }),
      empty: t("expenses.empty.title", { month: monthInText }),
      showMonth,
    };
  }
  const dayInText = formatCalendarDate(day, i18n.language);
  return {
    total: t("expenses.day_total.label", { day: dayInText }),
    empty: t("expenses.empty_day.title", { day: dayInText }),
    showMonth,
  };
}

function ExpensesOfMonth({ home }: { home: Household }) {
  const { t } = useTranslation();
  const open = useOpenMonth(home);
  const { today, month, day } = open;
  const texts = usePeriodTexts(open);
  const show = useShowPeriod(home.id);
  const { addExpense, changeExpense } = useOpenExpenseForm();
  const expenses = useExpenses(home.id, budgetMonthPeriod(month, home.monthStartDay));
  const shown = day ? expenses.data?.filter(({ date }) => date === day) : expenses.data;
  const currency = home.displayCurrency;

  return (
    <>
      <div className="grid gap-4 md:flex md:items-center md:justify-between">
        <PeriodHeader open={open} home={home} expenses={expenses.data} />
        {/* Always there, so screen readers say the new month after an arrow. */}
        <div aria-live="polite">
          {shown && (
            <p className="flex items-center justify-between gap-4 md:grid md:justify-items-end md:gap-0">
              <span className="text-sm text-text-muted">{texts.total}</span>
              <Amount size="large" money={{ amountMinor: sumAmounts(currency, shown), currency }} />
            </p>
          )}
        </div>
      </div>
      {day && (
        <div className="flex">
          <Chip
            trailingIcon="close"
            onClick={(event) => {
              // This button goes, and would take the focus with it.
              event.currentTarget.closest("main")?.focus({ preventScroll: true });
              show({ month });
            }}
          >
            {texts.showMonth}
          </Chip>
        </div>
      )}
      {!shown && <LoadState errorText={t("expenses.page.error")} load={expenses} />}
      {shown?.length === 0 && (
        <EmptyState
          icon="receipt_long"
          title={texts.empty}
          action={
            <Button icon="add" onClick={addExpense}>
              {t("expense_form.add.action")}
            </Button>
          }
        />
      )}
      {shown && (
        <ExpenseList
          expenses={shown}
          home={home}
          today={today}
          isOneDay={day !== undefined}
          onOpen={changeExpense}
        />
      )}
    </>
  );
}

function ExpensesOfHome({ id }: Me["households"][number]) {
  const { t } = useTranslation();
  const home = useHousehold(id);
  if (home.data) return <ExpensesOfMonth home={home.data} />;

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
