import { z } from "zod";

// The messages a form schema may use. Each has its text under "form" in the translations.
const FORM_ERRORS = [
  "required",
  "invalid",
  "invalid_amount",
  "zero_amount",
  "too_many_decimals",
  "too_large",
  "password_too_short",
  "too_long",
  "passwords_differ",
] as const;
export type FormError = (typeof FORM_ERRORS)[number];

const issueSchema = z.object({ message: z.enum(FORM_ERRORS) });

// Undefined for Zod's own English messages, so they never reach the screen.
export function readFormError(issue: unknown): FormError | undefined {
  return issueSchema.safeParse(issue).data?.message;
}
