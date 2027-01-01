import {
  MAX_PASSWORD_LENGTH,
  MAX_USER_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  registerSchema,
  signInSchema,
} from "@squirrel/schemas";
import { z } from "zod";
import type { FormError } from "../../shared/form/form-error";

const required = z
  .string()
  .trim()
  .min(1, "required" satisfies FormError);
const email = required.pipe(signInSchema.shape.email);

// The same rules as in the API, with our messages.
export const signInFormSchema = z.object({
  email,
  password: z
    .string()
    .min(1, "required" satisfies FormError)
    .max(MAX_PASSWORD_LENGTH, "too_long" satisfies FormError),
});

export const registerFormSchema = z
  .object({
    name: required
      .max(MAX_USER_NAME_LENGTH, "too_long" satisfies FormError)
      .pipe(registerSchema.shape.name),
    email,
    password: z
      .string()
      .min(1, "required" satisfies FormError)
      .min(MIN_PASSWORD_LENGTH, "password_too_short" satisfies FormError)
      .max(MAX_PASSWORD_LENGTH, "too_long" satisfies FormError),
    repeatedPassword: z.string().min(1, "required" satisfies FormError),
  })
  .refine(({ password, repeatedPassword }) => password === repeatedPassword, {
    path: ["repeatedPassword"],
    message: "passwords_differ" satisfies FormError,
  });
