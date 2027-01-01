import { useCanGoBack, useRouter } from "@tanstack/react-router";

// To the page this one was opened from. Without one, for example after opening a bookmark, to the
// page that is given.
export function useGoBack(goElsewhere: () => unknown) {
  const { history } = useRouter();
  const canGoBack = useCanGoBack();
  return () => (canGoBack ? history.back() : void goElsewhere());
}
