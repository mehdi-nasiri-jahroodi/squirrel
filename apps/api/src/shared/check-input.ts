import type { z } from "zod";
import { AppError } from "./app-error";

// Names the first field that is wrong. Fields the schema does not know are left out.
export function checkInput<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.output<Schema> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError("invalid_input", result.error.issues[0]?.path.join("."));
  }
  return result.data;
}
