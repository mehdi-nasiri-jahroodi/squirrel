import type { ApiError } from "@squirrel/schemas";
import type { Context } from "hono";
import type { ApiEnv } from "./api-env";

export function answerNotFound(context: Context<ApiEnv>) {
  const error: ApiError = { code: "not_found", requestId: context.get("requestId") };
  return context.json(error, 404);
}

export function answerUnexpectedError(cause: Error, context: Context<ApiEnv>) {
  const requestId = context.get("requestId");
  // Only the name: an error message can repeat amounts, notes or other request contents.
  console.error({ requestId, cause: cause.name });

  const error: ApiError = { code: "internal_error", requestId };
  return context.json(error, 500);
}
