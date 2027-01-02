import { createMediaHook } from "./create-media-hook";

// Wide enough for a table. The same width as lg in Tailwind.
export const useIsWide = createMediaHook("(width >= 64rem)");
