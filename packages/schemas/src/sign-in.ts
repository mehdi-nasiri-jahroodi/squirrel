import { z } from "zod";
import { nameSchema } from "./name";

export const MAX_USER_NAME_LENGTH = 80;
export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

const emailSchema = z.string().trim().max(254).pipe(z.email());

export const registerSchema = z.object({
  name: nameSchema(MAX_USER_NAME_LENGTH),
  email: emailSchema,
  password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH),
});
export type Register = z.infer<typeof registerSchema>;

// Without the minimum: a short password is simply a wrong one.
export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});
export type SignIn = z.infer<typeof signInSchema>;
