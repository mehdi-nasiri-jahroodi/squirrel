import { calendarDateIn } from "@squirrel/core";
import { useSyncExternalStore } from "react";

const ONE_MINUTE = 60 * 1000;

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, ONE_MINUTE);
  // A phone stops the timer of an app in the background.
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// Today in a time zone: the one of the home for its month, the one of the device for a new expense.
// It changes at midnight, also while the app stays open.
export const useToday = (timeZone: string) =>
  useSyncExternalStore(subscribe, () => calendarDateIn(new Date(), timeZone));
