import { useEffect } from "react";

// The keyboard of an iPhone covers the page and does not make it smaller. So a full screen panel
// takes its place and height from here, and its buttons stay above the keyboard.
export function useVisibleArea(isActive: boolean) {
  useEffect(() => {
    const visible = window.visualViewport;
    if (!isActive || !visible) return;
    const { style } = document.documentElement;

    function follow() {
      // Zoomed in, a person sees only a part of the panel and moves around in it.
      if (!visible || visible.scale > 1) return;
      style.setProperty("--visible-top", `${visible.offsetTop}px`);
      style.setProperty("--visible-height", `${visible.height}px`);
    }

    follow();
    visible.addEventListener("resize", follow);
    visible.addEventListener("scroll", follow);
    return () => {
      visible.removeEventListener("resize", follow);
      visible.removeEventListener("scroll", follow);
      style.removeProperty("--visible-top");
      style.removeProperty("--visible-height");
    };
  }, [isActive]);
}
