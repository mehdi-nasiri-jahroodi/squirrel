import { validator } from "hono/validator";
import type { z } from "zod";
import { AppError } from "./app-error";

// Every route that receives something uses this. Fields the schema does not know are left out.
export const readBody = <Schema extends z.ZodType>(schema: Schema) =>
  validator("json", (value): z.output<Schema> => {
    const result = schema.safeParse(value);
    if (!result.success) {
      throw new AppError("invalid_input", result.error.issues[0]?.path.join("."));
    }
    return result.data;
  });
