import { MAX_HOME_NAME_LENGTH, newHouseholdSchema } from "@squirrel/schemas";
import type { z } from "zod";
import type { FormError } from "../../shared/form/form-error";
import { memberNameSchema, requiredText } from "../../shared/member-form-schema";

// The same rules as in the API, with our messages.
export const setupFormSchema = newHouseholdSchema.omit({ id: true }).extend({
  name: requiredText
    .max(MAX_HOME_NAME_LENGTH, "too_long" satisfies FormError)
    .pipe(newHouseholdSchema.shape.name),
  displayCurrency: requiredText.pipe(newHouseholdSchema.shape.displayCurrency),
  timeZone: requiredText.pipe(newHouseholdSchema.shape.timeZone),
  displayName: memberNameSchema,
});

// What the form holds. The currency is empty until one is suggested or chosen.
export type SetupValues = z.input<typeof setupFormSchema>;
