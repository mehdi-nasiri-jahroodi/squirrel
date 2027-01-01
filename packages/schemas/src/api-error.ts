import { z } from "zod";

const errorCodeSchema = z.enum([
  "invalid_input",
  "not_signed_in",
  "wrong_credentials",
  "wrong_origin",
  "owner_only",
  "not_found",
  "household_not_found",
  "member_not_found",
  "category_not_found",
  "expense_not_found",
  "email_taken",
  "too_many_households",
  "too_many_members",
  "member_has_login",
  "already_in_household",
  "edit_conflict",
  "invite_ended",
  "expense_deleted",
  "too_many_requests",
  "service_busy",
  "internal_error",
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  requestId: z.string(),
  // Only for invalid_input: the field that is wrong, never what was typed.
  field: z.string().optional(),
  // Only where the app needs more, such as the current entry for edit_conflict. Never in a log.
  details: z.unknown().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
