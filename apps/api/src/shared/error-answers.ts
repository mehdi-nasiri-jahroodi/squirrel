import type { ApiError, ErrorCode } from "@squirrel/schemas";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";

const STATUSES: Record<ErrorCode, ContentfulStatusCode> = {
  not_signed_in: 401,
  no_household: 403,
  not_found: 404,
  member_not_found: 404,
  category_not_found: 404,
  too_many_requests: 429,
  internal_error: 500,
};

function answerWithCode(context: Context<ApiEnv>, code: ErrorCode) {
  const error: ApiError = { code, requestId: context.get("requestId") };
  return context.json(error, STATUSES[code]);
}

export function answerNotFound(context: Context<ApiEnv>) {
  return answerWithCode(context, "not_found");
}

// The cause of an unexpected error is not in the answer. The request log adds its name to the line.
export function answerError(cause: Error, context: Context<ApiEnv>) {
  return answerWithCode(context, cause instanceof AppError ? cause.code : "internal_error");
}
