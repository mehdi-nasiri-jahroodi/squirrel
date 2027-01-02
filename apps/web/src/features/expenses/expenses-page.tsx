import { type Household, type Me, useExpenses, useHousehold } from "@squirrel/api-client";
import { budgetMonthPeriod } from "@squirrel/core";
import { formatCalendarDate, formatMonth, useTranslation } from "@squirrel/i18n";
import { Chip } from "@squirrel/ui";
import { LoadState } from "../../shared/load-state";
import { useOpenHome } from "../../shared/open-home";
import { Page } from "../../shared/page";
import { ExpenseFilters } from "./expense-filters";
import { useExpenseFilters, useFilterExpenses } from "./expense-filters-provider";
import { ExpensesHeader, PeriodHeader } from "./expenses-header";
import { ExpensesTotal } from "./expenses-total";
import { focusPage } from "./focus-page";
import { FoundExpenses } from "./found-expenses";
import type { OpenMonth } from "./open-month";
import { useOpenMonth } from "./use-open-month";
import { usePhoneSearch } from "./use-phone-search";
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
  const { filters } = useExpenseFilters();
  const filter = useFilterExpenses(home);
  const { button: searchButton, ...search } = usePhoneSearch();
  const load = useExpenses(home.id, budgetMonthPeriod(month, home.monthStartDay));
  const expenses = day ? load.data?.filter(({ date }) => date === day) : load.data;
  const found = expenses && filter(expenses, filters);

  return (
    <>
      {/* On the web, the total stands beside the title, and on a phone above the rows. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-y-6">
        <PeriodHeader open={open} home={home} expenses={load.data} actions={searchButton} />
        <div className="md:col-span-2 md:row-start-2">
          <ExpenseFilters home={home} foundCount={found?.length} {...search}>
            {day && (
              <Chip
                trailingIcon="close"
                onClick={(event) => {
                  focusPage(event.currentTarget);
                  show({ month });
                }}
              >
                {texts.showMonth}
              </Chip>
            )}
          </ExpenseFilters>
        </div>
        {/* Always there, so screen readers say what changed after an arrow or a filter. */}
        <div
          aria-live="polite"
          // With room for the line about filters, so choosing one does not move the filters.
          className="md:col-start-2 md:row-start-1 md:grid md:min-h-18 md:content-center"
        >
          {expenses && found && (
            <ExpensesTotal
              label={texts.total}
              expenses={expenses}
              found={found}
              currency={home.displayCurrency}
            />
          )}
        </div>
      </div>
      {expenses && found ? (
        <FoundExpenses
          home={home}
          today={today}
          isOneDay={day !== undefined}
          expenses={expenses}
          found={found}
          emptyTitle={texts.empty}
        />
      ) : (
        <LoadState errorText={t("expenses.page.error")} load={load} />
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
