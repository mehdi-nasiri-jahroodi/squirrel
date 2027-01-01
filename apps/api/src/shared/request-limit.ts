import type { Context, MiddlewareHandler } from "hono";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";
import { findCallerNetwork } from "./caller-network";

// Counted by IP address, because here someone could guess a password or the secret of an invite.
const GUESSABLE = ["/api/auth/", "/api/invites/"];

function countRequest(context: Context<ApiEnv>) {
  const { env, req, var: variables } = context;
  // Cloudflare sets this header itself, so a caller cannot fake it.
  const caller = findCallerNetwork(req.header("CF-Connecting-IP") ?? "unknown");

  if (GUESSABLE.some((start) => req.path.startsWith(start))) {
    return env.SIGN_IN_LIMIT.limit({ key: caller });
  }
  if (variables.person) return env.USER_LIMIT.limit({ key: variables.person.userId });
  return env.SIGNED_OUT_LIMIT.limit({ key: caller });
}

export const limitRequests: MiddlewareHandler<ApiEnv> = async (context, next) => {
  const { success } = await countRequest(context);
  if (!success) throw new AppError("too_many_requests");

  await next();
};
