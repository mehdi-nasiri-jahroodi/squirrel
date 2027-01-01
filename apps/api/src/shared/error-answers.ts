import type { ApiError, ErrorCode } from "@squirrel/schemas";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";

const STATUSES: Record<ErrorCode, ContentfulStatusCode> = {
  invalid_input: 400,
  not_signed_in: 401,
  wrong_credentials: 401,
  wrong_origin: 403,
  owner_only: 403,
  not_found: 404,
  household_not_found: 404,
  member_not_found: 404,
  category_not_found: 404,
  expense_not_found: 404,
  email_taken: 409,
  too_many_households: 409,
  too_many_members: 409,
  member_has_login: 409,
  already_in_household: 409,
  edit_conflict: 409,
  invite_ended: 410,
  expense_deleted: 410,
  too_many_requests: 429,
  service_busy: 503,
  internal_error: 500,
};

function answerWithCode(
  context: Context<ApiEnv>,
  code: ErrorCode,
  { field, details }: Pick<ApiError, "field" | "details"> = {},
) {
  // A field or details without a value are left out of the JSON.
  const error: ApiError = { code, requestId: context.get("requestId"), field, details };
  return context.json(error, STATUSES[code]);
}

export function answerNotFound(context: Context<ApiEnv>) {
  return answerWithCode(context, "not_found");
}

// The cause of an unexpected error is not in the answer. The request log adds its name to the line.
export function answerError(cause: Error, context: Context<ApiEnv>) {
  if (cause instanceof AppError) return answerWithCode(context, cause.code, cause);
  // Hono throws this itself when a body is not JSON.
  if (cause instanceof HTTPException && cause.status === 400) {
    return answerWithCode(context, "invalid_input");
  }
  return answerWithCode(context, "internal_error");
}
