import { formatMonth, useTranslation } from "@squirrel/i18n";
import { IconButton } from "../actions/icon-button";
import { FIRST_YEAR, LAST_YEAR } from "./calendar-dates";

export type MonthGridProps = {
  // Such as "2027-01".
  value: string;
  onChange: (month: string) => void;
  // The year shown. It can differ from the year of the chosen month.
  year: number;
  onYearChange: (year: number) => void;
  // For a month that cannot be opened. Every month can be chosen without it.
  isDisabled?: (month: string) => boolean;
};

const MONTH_NUMBERS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"));

// The twelve months of a year, with arrows for the year before and after.
export function MonthGrid({ value, onChange, year, onYearChange, isDisabled }: MonthGridProps) {
  const { t, i18n } = useTranslation();
  const yearName = formatMonth(`${year}-01`, i18n.language, "year");

  return (
    // The group says the year, so each button needs only the name of its month.
    <div role="group" aria-label={yearName} className="grid content-start gap-2.5">
      <div className="flex items-center justify-between">
        <IconButton
          icon="chevron_left"
          label={t("ui.previous_year.action")}
          disabled={year <= FIRST_YEAR}
          onClick={() => onYearChange(year - 1)}
        />
        <span aria-live="polite" className="text-xl font-bold tabular-nums">
          {yearName}
        </span>
        <IconButton
          icon="chevron_right"
          label={t("ui.next_year.action")}
          disabled={year >= LAST_YEAR}
          onClick={() => onYearChange(year + 1)}
        />
      </div>
      <div className="grid grid-cols-4 gap-1.5 md:grid-cols-3">
        {MONTH_NUMBERS.map((number) => {
          const month = `${year}-${number}`;
          return (
            <button
              key={number}
              type="button"
              aria-pressed={month === value}
              disabled={isDisabled?.(month)}
              onClick={() => onChange(month)}
              className="pressable focus-ring min-h-11 rounded-md font-medium text-text-muted aria-pressed:rounded-pill aria-pressed:bg-brand aria-pressed:font-bold aria-pressed:text-on-brand disabled:opacity-50 md:min-h-12"
            >
              {formatMonth(month, i18n.language, "short_name")}
            </button>
          );
        })}
      </div>
    </div>
  );
}
