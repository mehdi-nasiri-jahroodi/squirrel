import { useEffect, useEffectEvent } from "react";

// The back button of a phone closes the newest overlay instead of leaving the page. For this, each
// open overlay has its own entry in the browser history, and the entry knows its depth.
const openOverlays: (() => void)[] = [];
let isListening = false;
let isGoingBack = false;

function readDepth(): number {
  return window.history.state?.overlayDepth ?? 0;
}

function matchHistory() {
  if (isGoingBack) return;
  const depth = readDepth();

  for (let next = depth + 1; next <= openOverlays.length; next += 1) {
    window.history.pushState({ ...window.history.state, overlayDepth: next }, "");
  }
  if (depth > openOverlays.length) {
    isGoingBack = true;
    window.history.go(openOverlays.length - depth);
  }
}

// A moment later, so one overlay that replaces another needs no change at all.
function matchHistorySoon() {
  window.setTimeout(matchHistory);
}

function handleBack() {
  // Our own step back, after an overlay was closed in another way.
  if (isGoingBack) isGoingBack = false;
  else for (const close of openOverlays.slice(readDepth()).toReversed()) close();
  // An overlay that stayed open gets its entry again.
  matchHistorySoon();
}

export function useBackToClose(isOpen: boolean, onClose: () => void) {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!isOpen) return;
    if (!isListening) {
      window.addEventListener("popstate", handleBack);
      isListening = true;
    }
    const closeThis = () => close();
    openOverlays.push(closeThis);
    matchHistorySoon();

    return () => {
      openOverlays.splice(openOverlays.indexOf(closeThis), 1);
      matchHistorySoon();
    };
  }, [isOpen]);

  // What is chosen in an overlay can change the address while it stays open, such as a month in the
  // calendar. It then needs an entry on top of the new one, or back would undo the choice instead of
  // closing it. In every other case this finds nothing to do.
  useEffect(() => {
    if (isOpen) matchHistorySoon();
  });
}
