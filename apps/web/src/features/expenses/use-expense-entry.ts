import { type Household, useReloadHome } from "@squirrel/api-client";
import type { CalendarDate } from "@squirrel/schemas";
import { useIsWide } from "@squirrel/ui";
import { evaluate, useSelector } from "@tanstack/react-form";
import { useEffect, useEffectEvent, useState } from "react";
import { readDeviceTimeZone } from "../../shared/device-time-zone";
import { useToday } from "../../shared/use-today";
import { emptyValues } from "./expense-form-values";
import { useClosedFormMessages } from "./use-closed-form-messages";
import { useExpenseForm } from "./use-expense-form";

// The new expense in the first row of the table. It belongs to the page and not to the table, so
// loading another month does not throw away what is typed.
export function useExpenseEntry(home: Household, shownDay: CalendarDate | undefined) {
  // On this device, as in the form.
  const today = useToday(readDeviceTimeZone());
  const date = shownDay ?? today;
  const { form, startValues, startWith, ...entry } = useExpenseForm({
    home,
    start: () => emptyValues(home, date),
    currency: home.displayCurrency,
    isOpen: true,
    nextDate: date,
  });
  const isChanged = useSelector(form.store, ({ values }) => !evaluate(values, startValues));

  // An empty row follows the day on screen. One that is filled in keeps its day.
  const followDay = useEffectEvent(() => {
    if (!isChanged && startValues.date !== date) startWith(emptyValues(home, date));
  });
  // Also for each new row: another day can be chosen while the one before is still saving.
  useEffect(() => followDay(), [date, entry.entryId]);

  // The locked row disappears with the page, and with it the only place that says so.
  const { sayItMayBeSaved } = useClosedFormMessages();
  const reloadHome = useReloadHome(home.id);
  const leave = useEffectEvent(() => {
    if (!entry.isUnclear || entry.isSending) return;
    sayItMayBeSaved();
    reloadHome();
  });
  useEffect(() => () => leave(), []);

  return { ...entry, form, today, isChanged };
}

export type ExpenseEntry = ReturnType<typeof useExpenseEntry>;

// The table in a wide window, the list in any other. When the window gets narrow while the first row
// is filled in, the table stays until that expense is saved.
export function useShowsTable({ entryId, isChanged }: ExpenseEntry) {
  const isWide = useIsWide();
  const [wasWide, setWasWide] = useState(isWide);
  const [keptId, setKeptId] = useState<string>();

  if (isWide !== wasWide) {
    setWasWide(isWide);
    setKeptId(isChanged ? entryId : undefined);
  }
  return isWide || keptId === entryId;
}
