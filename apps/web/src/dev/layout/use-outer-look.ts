import { useEffect, useState } from "react";
import type { Direction } from "../switches";

// Inside a frame of the kitchen sink, the page follows its theme and direction.
export function useOuterLook() {
  const [direction, setDirection] = useState<Direction>("ltr");

  useEffect(() => {
    const outer = window.parent.document.documentElement;
    const inner = document.documentElement;
    if (outer === inner) return;

    const follow = () => {
      const { theme } = outer.dataset;
      if (theme) inner.dataset.theme = theme;
      else delete inner.dataset.theme;
      inner.dir = outer.dir;
      setDirection(outer.dir === "rtl" ? "rtl" : "ltr");
    };
    follow();
    const observer = new MutationObserver(follow);
    observer.observe(outer, { attributeFilter: ["dir", "data-theme"] });
    return () => observer.disconnect();
  }, []);

  return direction;
}
