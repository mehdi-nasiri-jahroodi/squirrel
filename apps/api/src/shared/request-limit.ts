import type { MiddlewareHandler } from "hono";
import type { ApiEnv } from "./api-env";
import { answerTooManyRequests } from "./error-answers";

export const limitRequests: MiddlewareHandler<ApiEnv> = async (context, next) => {
  // Cloudflare sets this header itself, so a caller cannot fake it.
  const callerAddress = context.req.header("CF-Connecting-IP") ?? "unknown";
  const { success } = await context.env.SIGNED_OUT_LIMIT.limit({ key: callerAddress });
  if (!success) return answerTooManyRequests(context);

  await next();
};
