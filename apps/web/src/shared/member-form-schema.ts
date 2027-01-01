import { MAX_MEMBER_NAME_LENGTH, newMemberSchema } from "@squirrel/schemas";
import { z } from "zod";
import type { FormError } from "./form/form-error";

// The same rules as in the API, with our messages.
export const requiredText = z
  .string()
  .trim()
  .min(1, "required" satisfies FormError);
export const memberNameSchema = requiredText
  .max(MAX_MEMBER_NAME_LENGTH, "too_long" satisfies FormError)
  .pipe(newMemberSchema.shape.displayName);

export const memberFormSchema = newMemberSchema.extend({ displayName: memberNameSchema });
