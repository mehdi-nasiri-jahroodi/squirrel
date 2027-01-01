import { validator } from "hono/validator";
import type { z } from "zod";
import { checkInput } from "./check-input";

// For the part of an address after the question mark. Its values always arrive as text.
export const readQuery = <Schema extends z.ZodType>(schema: Schema) =>
  validator("query", (value): z.output<Schema> => checkInput(schema, value));
