import { z } from "zod";

const errorCodeSchema = z.enum(["not_found", "internal_error"]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  requestId: z.string(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
