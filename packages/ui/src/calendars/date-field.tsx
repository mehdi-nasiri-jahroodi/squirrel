import { formatCalendarDate, useTranslation } from "@squirrel/i18n";
import { useState } from "react";
import type { FieldBasics } from "../inputs/field";
import { PickerField } from "../inputs/picker-field";
import { ResponsivePopover } from "../overlays/responsive-popover";
import { DayCalendar } from "./day-calendar";

export type DateFieldProps = FieldBasics & {
  // Such as "2027-01-15". Empty until a day is chosen.
  value: string;
  onChange: (date: string) => void;
  onBlur?: (() => void) | undefined;
  today: string;
  placeholder?: string | undefined;
};

// A field that opens a calendar: beside it on the web, in a sheet on a phone.
export function DateField({ value, onChange, onBlur, today, ...field }: DateFieldProps) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  function describeValue() {
    if (!value) return "";
    if (value === today) return t("ui.today.label");
    const isThisYear = value.slice(0, 4) === today.slice(0, 4);
    return formatCalendarDate(value, i18n.language, isThisYear ? "short" : "short_with_year");
  }

  function changeOpen(willOpen: boolean) {
    setIsOpen(willOpen);
    // Only now has the person left the field, not when the calendar took the focus.
    if (!willOpen) onBlur?.();
  }

  return (
    <ResponsivePopover
      title={field.label}
      isOpen={isOpen}
      onOpenChange={changeOpen}
      trigger={<PickerField {...field} value={describeValue()} />}
    >
      <DayCalendar
        value={value}
        onChange={(date) => {
          onChange(date);
          changeOpen(false);
        }}
        today={today}
        autoFocus
      />
    </ResponsivePopover>
  );
}
