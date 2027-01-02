import {
  DayButton,
  type DayButtonProps,
  DayPicker,
  type NextMonthButtonProps,
  type PreviousMonthButtonProps,
} from "@daypicker/react";
import { formatCalendarDate, formatMonth, useTranslation } from "@squirrel/i18n";
import { Direction } from "radix-ui";
import { IconButton } from "../actions/icon-button";
import { FIRST_YEAR, LAST_YEAR, readDate, writeDate } from "./calendar-dates";

export type DayGridProps = {
  value: string;
  onChange: (date: string) => void;
  today: string;
  // Days with a dot, and what the dot means for screen readers, such as "has expenses".
  marks?: { dates: ReadonlySet<string>; label: string } | undefined;
  // Exactly these days in one grid, also across two months. Without it, the calendar shows a month
  // and has arrows for the others.
  period?: { start: string; end: string; label: string } | undefined;
  // For a calendar that opens on its own: the keyboard starts on the chosen day.
  autoFocus?: boolean | undefined;
};

const CLASS_NAMES = {
  month: "grid grid-cols-[3rem_minmax(0,1fr)_3rem] items-center gap-y-2",
  month_caption: "text-center font-bold",
  // Space only between the rows: on a small phone, a day needs the full width for a finger.
  month_grid: "col-span-3 w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-1",
  weekday: "pb-1 text-xs font-normal text-text-muted",
  day: "p-0",
};

function PreviousMonthButton({ onClick, ...rest }: PreviousMonthButtonProps) {
  return <ArrowButton icon="chevron_left" onClick={onClick} {...rest} />;
}

function NextMonthButton({ onClick, ...rest }: NextMonthButtonProps) {
  return <ArrowButton icon="chevron_right" onClick={onClick} {...rest} />;
}

type ArrowButtonProps = PreviousMonthButtonProps & { icon: "chevron_left" | "chevron_right" };

function ArrowButton({ icon, onClick, ...rest }: ArrowButtonProps) {
  return (
    <IconButton
      icon={icon}
      label={rest["aria-label"] ?? ""}
      disabled={rest["aria-disabled"] === true}
      onClick={onClick}
    />
  );
}

function readLook({ selected, today, future }: DayButtonProps["modifiers"]) {
  if (selected) return "rounded-pill border-transparent bg-brand font-bold text-on-brand";
  if (today) return "rounded-md border-brand-text font-bold";
  return `rounded-md border-transparent ${future ? "text-text-muted" : "font-medium"}`;
}

// DayPicker's own button moves the focus. Only the look and the dot are ours.
function Day({ children, className: _replaced, ...rest }: DayButtonProps) {
  const { selected, today, marked } = rest.modifiers;

  return (
    <DayButton
      {...rest}
      aria-pressed={selected === true}
      aria-current={today ? "date" : undefined}
      className={`pressable focus-ring relative grid h-11 w-full place-items-center border-2 tabular-nums focus-visible:z-10 ${readLook(rest.modifiers)}`}
    >
      {children}
      {marked && (
        <span
          className={`absolute inset-x-0 bottom-1 mx-auto size-1.25 rounded-full ${selected ? "bg-on-brand" : "bg-brand-text"}`}
        />
      )}
    </DayButton>
  );
}

const COMPONENTS = { DayButton: Day, PreviousMonthButton, NextMonthButton };

// DayPicker asks these what a month is. With them, a budget month such as 25 January to 24 February
// is one month with one grid.
function treatAsMonth({ start, end }: { start: string; end: string }) {
  const isInside = (date: Date) => start <= writeDate(date) && writeDate(date) <= end;

  return {
    startOfMonth: (date: Date) => (isInside(date) ? readDate(start) : date),
    endOfMonth: (date: Date) => (isInside(date) ? readDate(end) : date),
    isSameMonth: (one: Date, other: Date) => isInside(one) === isInside(other),
  };
}

// The only file that imports React DayPicker. DayCalendar loads it when it is shown.
export function DayGrid({
  value,
  onChange,
  today,
  marks,
  period,
  autoFocus = false,
}: DayGridProps) {
  const { t, i18n } = useTranslation();
  const direction = Direction.useDirection();
  const locale = i18n.language;
  const nameMonth = (date: Date) => formatMonth(writeDate(date).slice(0, 7), locale);
  const nameWeekday = (date: Date) => formatCalendarDate(writeDate(date), locale, "weekday");
  const nameDay = (date: Date) => formatCalendarDate(writeDate(date), locale);

  return (
    <DayPicker
      mode="single"
      required
      selected={value ? readDate(value) : undefined}
      onSelect={(date) => onChange(writeDate(date))}
      today={readDate(today)}
      modifiers={{
        marked: (date) => marks?.dates.has(writeDate(date)) ?? false,
        future: (date) => writeDate(date) > today,
      }}
      autoFocus={autoFocus}
      weekStartsOn={1}
      dir={direction}
      lang={locale}
      {...(period
        ? {
            month: readDate(period.start),
            dateLib: treatAsMonth(period),
            hideNavigation: true,
            // The arrow keys stop at the first and the last day.
            disableNavigation: true,
          }
        : {
            defaultMonth: readDate(value || today),
            startMonth: new Date(FIRST_YEAR, 0),
            endMonth: new Date(LAST_YEAR, 11),
            navLayout: "around",
          })}
      components={COMPONENTS}
      classNames={{ ...CLASS_NAMES, ...(period && { month_caption: "hidden" }) }}
      formatters={{
        formatCaption: nameMonth,
        formatDay: (date) => formatCalendarDate(writeDate(date), locale, "day"),
        formatWeekdayName: nameWeekday,
      }}
      labels={{
        labelGrid: (date) => period?.label ?? nameMonth(date),
        labelWeekday: nameWeekday,
        labelPrevious: () => t("ui.previous_month.action"),
        labelNext: () => t("ui.next_month.action"),
        labelDayButton: (date, { marked }) =>
          marked && marks
            ? t("ui.marked_day.label", { day: nameDay(date), mark: marks.label })
            : nameDay(date),
      }}
    />
  );
}
