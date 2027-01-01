import { z } from "zod";

// Some characters show nothing, such as a zero-width space. A name needs at least one that does.
// Control characters are refused. Invisible joiners are fine: Persian and many emojis need them.
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;
const CONTROL = /\p{Cc}/u;

export const nameSchema = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .refine((name) => VISIBLE.test(name) && !CONTROL.test(name));
