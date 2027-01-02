import { createMediaHook } from "./create-media-hook";

// The same width as md in Tailwind.
export const useIsPhone = createMediaHook("(width < 48rem)");
