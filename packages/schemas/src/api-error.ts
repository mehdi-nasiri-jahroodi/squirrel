import { z } from "zod";

const errorCodeSchema = z.enum(["not_found", "too_many_requests", "internal_error"]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  requestId: z.string(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
