import type { MiddlewareHandler } from "hono";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";

export const limitRequests: MiddlewareHandler<ApiEnv> = async (context, next) => {
  // Cloudflare sets this header itself, so a caller cannot fake it.
  const callerAddress = context.req.header("CF-Connecting-IP") ?? "unknown";
  const { success } = await context.env.SIGNED_OUT_LIMIT.limit({ key: callerAddress });
  if (!success) throw new AppError("too_many_requests");

  await next();
};
