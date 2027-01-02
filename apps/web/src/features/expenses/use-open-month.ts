import type { Household } from "@squirrel/api-client";
import { calendarDateIn } from "@squirrel/core";
import { useRouter, useSearch } from "@tanstack/react-router";
import { useToday } from "../../shared/use-today";
import { readOpenMonth } from "./open-month";

// The month or day on screen. On another page it is the month that Expenses would open with.
export function useOpenMonth({ timeZone, monthStartDay }: Household) {
  return readOpenMonth(useSearch({ strict: false }), useToday(timeZone), monthStartDay);
}

// The same at the moment of asking, for a message that can come long after its form is gone.
export function useReadOpenMonth({ timeZone, monthStartDay }: Household) {
  const router = useRouter();
  return () =>
    readOpenMonth(
      router.state.location.search,
      calendarDateIn(new Date(), timeZone),
      monthStartDay,
    );
}
