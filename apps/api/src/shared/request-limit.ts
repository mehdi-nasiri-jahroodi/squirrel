import type { Context, MiddlewareHandler } from "hono";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";
import { findCallerNetwork } from "./caller-network";

function countRequest(context: Context<ApiEnv>) {
  const { env, req, var: variables } = context;
  // Cloudflare sets this header itself, so a caller cannot fake it.
  const caller = findCallerNetwork(req.header("CF-Connecting-IP") ?? "unknown");

  if (req.path.startsWith("/api/auth/")) return env.SIGN_IN_LIMIT.limit({ key: caller });
  if (variables.person) return env.USER_LIMIT.limit({ key: variables.person.userId });
  return env.SIGNED_OUT_LIMIT.limit({ key: caller });
}

export const limitRequests: MiddlewareHandler<ApiEnv> = async (context, next) => {
  const { success } = await countRequest(context);
  if (!success) throw new AppError("too_many_requests");

  await next();
};
