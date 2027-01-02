import { type ComponentType, useEffect, useState } from "react";
import type { DayGridProps } from "./day-grid";

type DayGridComponent = ComponentType<DayGridProps>;

// Kept after the first time, so the next calendar is there at once.
let loaded: DayGridComponent | undefined;

// React.lazy would throw after a failed download and take the form around the calendar with it. Here
// the person can try again.
export function useDayGrid() {
  const [DayGrid, setDayGrid] = useState<DayGridComponent | undefined>(() => loaded);
  const [isLoading, setIsLoading] = useState(true);
  const [hasRetried, setHasRetried] = useState(false);

  function load() {
    setIsLoading(true);
    import("./day-grid").then(
      (file) => {
        loaded = file.DayGrid;
        setDayGrid(() => file.DayGrid);
      },
      () => setIsLoading(false),
    );
  }

  function retry() {
    setHasRetried(true);
    load();
  }

  useEffect(() => {
    if (!loaded) load();
  }, []);

  return { DayGrid, isLoading, hasRetried, retry };
}
