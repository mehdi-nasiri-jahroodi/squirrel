import { type Household, useMe } from "@squirrel/api-client";
import { shiftDay, shiftMonth } from "@squirrel/core";
import { formatCalendarDate, formatMonth, useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { IconButton, PageHeader, type PageHeaderProps } from "@squirrel/ui";
import type { ReactElement, ReactNode } from "react";
import { HomeSwitcher } from "../../shared/home-switcher";
import { useOpenHome } from "../../shared/open-home";
import { MonthOrDay } from "./month-or-day";
import { canOpenDay, canOpenMonth, type OpenMonth } from "./open-month";
import { useShowPeriod } from "./use-show-period";

// With the button for switching homes, from the second home on.
export function ExpensesHeader(props: PageHeaderProps) {
  const home = useOpenHome();
  const hasSeveralHomes = (useMe().data?.households.length ?? 0) > 1;
  if (!home || !hasSeveralHomes) return <PageHeader {...props} />;

  const above = {
    title: home.name,
    menu: (button: ReactElement) => <HomeSwitcher openHomeId={home.id} trigger={button} />,
  };
  return <PageHeader above={above} {...props} />;
}

type OpenMonthProps = { open: OpenMonth; home: Household };

// One month back or forward, or one day while only a day is shown.
function Arrows({ open: { month, day }, home }: OpenMonthProps) {
  const { t } = useTranslation();
  const show = useShowPeriod(home.id);

  function arrow(count: 1 | -1) {
    const variant = "neutral" as const;
    if (day) {
      const next = shiftDay(day, count);
      const disabled = !canOpenDay(next, home.monthStartDay);
      return { variant, disabled, onClick: () => show({ day: next }) };
    }
    const next = shiftMonth(month, count);
    const disabled = !canOpenMonth(next, home.monthStartDay);
    return { variant, disabled, onClick: () => show({ month: next }) };
  }

  return (
    // On a phone, the calendar behind the title is enough.
    <div className="hidden gap-2 md:flex">
      <IconButton
        icon="chevron_left"
        label={day ? t("expenses.previous_day.action") : t("expenses.previous_month.action")}
        {...arrow(-1)}
      />
      <IconButton
        icon="chevron_right"
        label={day ? t("expenses.next_day.action") : t("expenses.next_month.action")}
        {...arrow(1)}
      />
    </div>
  );
}

function useTitles({ today, thisMonth, month, day }: OpenMonth) {
  const { language } = useTranslation().i18n;
  // On a phone, the year is named only when it is another one, and then the month is short.
  if (day) {
    const isThisYear = day.slice(0, 4) === today.slice(0, 4);
    return {
      phone: formatCalendarDate(day, language, isThisYear ? "date" : "short_with_year"),
      web: formatCalendarDate(day, language, "date_with_year"),
    };
  }
  const isThisYear = month.slice(0, 4) === thisMonth.slice(0, 4);
  return {
    phone: formatMonth(month, language, isThisYear ? "name" : "short"),
    web: formatMonth(month, language),
  };
}

// The month or day shown, as the button that opens the calendar.
export function PeriodHeader({
  open,
  home,
  expenses,
  actions,
}: OpenMonthProps & { expenses: Expense[] | undefined; actions: ReactNode }) {
  const titles = useTitles(open);

  return (
    <ExpensesHeader
      title={
        <>
          <span className="md:hidden">{titles.phone}</span>
          <span className="hidden md:inline">{titles.web}</span>
        </>
      }
      titleMenu={(button) => (
        <MonthOrDay open={open} home={home} expenses={expenses} trigger={button} />
      )}
      titleActions={<Arrows open={open} home={home} />}
      actions={actions}
    />
  );
}
