import { Direction } from "radix-ui";
import type { ReactNode } from "react";

type DirectionProviderProps = { direction: "ltr" | "rtl"; children: ReactNode };

// Tells Radix which way the arrow keys and menus go. The page itself needs the same value in dir.
export function DirectionProvider({ direction, children }: DirectionProviderProps) {
  return <Direction.Provider dir={direction}>{children}</Direction.Provider>;
}
