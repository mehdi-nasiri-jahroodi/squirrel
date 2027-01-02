import { useTranslation } from "@squirrel/i18n";
import { ErrorState } from "../feedback/error-state";
import { Skeleton } from "../feedback/skeleton";
import type { DayGridProps } from "./day-grid";
import { useDayGrid } from "./use-day-grid";

export type DayCalendarProps = DayGridProps;

// Chooses one day. Dates go in and out as text such as "2027-01-15"; the value is empty until a day
// is chosen. The library behind it is loaded only when the first calendar is shown.
export function DayCalendar(props: DayCalendarProps) {
  const { t } = useTranslation();
  const { DayGrid, isLoading, hasRetried, retry } = useDayGrid();

  if (DayGrid) return <DayGrid {...props} />;
  if (isLoading) return <Skeleton count={5} />;
  // After a deploy, an app that stayed open asks for a file that is gone. Only a reload helps then,
  // but it would empty a form, so the person decides.
  const text = hasRetried ? t("ui.calendar_again.error") : t("ui.calendar.error");
  return <ErrorState text={text} onRetry={retry} />;
}
