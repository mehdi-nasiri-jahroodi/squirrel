import { useSyncExternalStore } from "react";

// A hook that follows the width of the window. Only for a different behavior: a different look is a
// class of Tailwind, such as md:.
export function createMediaHook(media: string) {
  function subscribe(onChange: () => void) {
    const query = window.matchMedia(media);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }
  const read = () => window.matchMedia(media).matches;
  return () => useSyncExternalStore(subscribe, read);
}
