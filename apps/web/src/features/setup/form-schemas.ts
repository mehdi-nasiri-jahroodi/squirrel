import {
  MAX_HOME_NAME_LENGTH,
  MAX_MEMBER_NAME_LENGTH,
  newHouseholdSchema,
  newMemberSchema,
} from "@squirrel/schemas";
import { z } from "zod";
import type { FormError } from "../../shared/form/form-error";

const required = z
  .string()
  .trim()
  .min(1, "required" satisfies FormError);
const memberName = required
  .max(MAX_MEMBER_NAME_LENGTH, "too_long" satisfies FormError)
  .pipe(newMemberSchema.shape.displayName);

// The same rules as in the API, with our messages.
export const memberFormSchema = newMemberSchema.extend({ displayName: memberName });

export const setupFormSchema = newHouseholdSchema.omit({ id: true }).extend({
  name: required
    .max(MAX_HOME_NAME_LENGTH, "too_long" satisfies FormError)
    .pipe(newHouseholdSchema.shape.name),
  displayCurrency: required.pipe(newHouseholdSchema.shape.displayCurrency),
  timeZone: required.pipe(newHouseholdSchema.shape.timeZone),
  displayName: memberName,
});

// What the form holds. The currency is empty until one is suggested or chosen.
export type SetupValues = z.input<typeof setupFormSchema>;
