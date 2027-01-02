import type { Household } from "@squirrel/api-client";
import { budgetMonthPeriod } from "@squirrel/core";
import { formatMonth, useTranslation } from "@squirrel/i18n";
import type { Expense } from "@squirrel/schemas";
import { Button, DayCalendar, MonthGrid, ResponsivePopover } from "@squirrel/ui";
import { type ReactElement, useState } from "react";
import { canOpenMonth, type OpenMonth } from "./open-month";
import { useShowPeriod } from "./use-show-period";

type ChoiceProps = {
  home: Household;
  open: OpenMonth;
  // Of the whole month. Undefined while they load.
  expenses: Expense[] | undefined;
};

function Choice({ home, open, expenses, onDone }: ChoiceProps & { onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const { today, month, day = "" } = open;
  const show = useShowPeriod(home.id);
  // Created each time it opens, so it starts with the year of the month shown.
  const [year, setYear] = useState(() => Number(month.slice(0, 4)));
  const title = t("expenses.one_day.title", { month: formatMonth(month, i18n.language, "name") });

  function showDay(chosen: string) {
    if (chosen !== day) show({ day: chosen });
    onDone();
  }

  return (
    <div className="grid gap-4 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-9">
      <MonthGrid
        value={month}
        // It stays open, because a day of this month can be next.
        onChange={(chosen) => {
          // The same again would only add a step for the back button.
          if (chosen !== month || day) show({ month: chosen });
        }}
        year={year}
        onYearChange={setYear}
        isDisabled={(listed) => !canOpenMonth(listed, home.monthStartDay)}
      />
      <div className="grid content-start gap-2 border-t border-surface-high pt-4 md:border-t-0 md:pt-2.5">
        <h2 className="text-lg font-bold">{title}</h2>
        <DayCalendar
          value={day}
          onChange={showDay}
          today={today}
          marks={{
            dates: new Set(expenses?.map(({ date }) => date)),
            label: t("expenses.has_expenses.label"),
          }}
          period={{ ...budgetMonthPeriod(month, home.monthStartDay), label: title }}
        />
        <Button variant="tonal" isFullWidth onClick={() => showDay(today)}>
          {t("expenses.show_today.action")}
        </Button>
      </div>
    </div>
  );
}

// The title of the page is its button: beside it on the web, a sheet on a phone.
export function MonthOrDay({ trigger, ...choice }: ChoiceProps & { trigger: ReactElement }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <ResponsivePopover
      size="wide"
      title={t("expenses.calendar.title")}
      trigger={trigger}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
    >
      <Choice {...choice} onDone={() => setIsOpen(false)} />
    </ResponsivePopover>
  );
}
