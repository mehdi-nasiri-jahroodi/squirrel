import { useLayoutEffect, useSyncExternalStore } from "react";
import { GROUPS } from "./groups";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

// The open group is in the address, so a reload or a shared link shows the same place.
export function useOpenGroupId() {
  const address = useSyncExternalStore(subscribe, () => window.location.hash.slice(1));
  const wanted = address.split("/").at(0);
  const isKnown = wanted === "all" || GROUPS.some(({ id }) => id === wanted);

  // The browser looks for the part before the new group is on the page, so this looks again.
  useLayoutEffect(() => {
    const part = document.getElementById(address);
    if (part) part.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [address]);

  return isKnown && wanted ? wanted : "foundation";
}
