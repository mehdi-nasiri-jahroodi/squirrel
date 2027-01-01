import { validator } from "hono/validator";
import type { z } from "zod";
import { checkInput } from "./check-input";

// Every route that receives something uses this.
export const readBody = <Schema extends z.ZodType>(schema: Schema) =>
  validator("json", (value): z.output<Schema> => checkInput(schema, value));
