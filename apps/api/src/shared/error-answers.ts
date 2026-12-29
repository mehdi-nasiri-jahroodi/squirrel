import type { ApiError } from "@squirrel/schemas";
import type { Context } from "hono";
import type { ApiEnv } from "./api-env";

export function answerNotFound(context: Context<ApiEnv>) {
  const error: ApiError = { code: "not_found", requestId: context.get("requestId") };
  return context.json(error, 404);
}

export function answerTooManyRequests(context: Context<ApiEnv>) {
  const error: ApiError = { code: "too_many_requests", requestId: context.get("requestId") };
  return context.json(error, 429);
}

// The cause is not in the answer. The request log adds its name to the line.
export function answerUnexpectedError(_cause: Error, context: Context<ApiEnv>) {
  const error: ApiError = { code: "internal_error", requestId: context.get("requestId") };
  return context.json(error, 500);
}
