import { useSyncExternalStore } from "react";

// The same width as md in Tailwind.
const PHONE = "(width < 48rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// Only for a different behavior. A different look is a md: class.
export function useIsPhone() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);
}
