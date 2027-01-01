import { isAPIError } from "better-auth/api";
import type { Context, MiddlewareHandler } from "hono";
import { routePath } from "hono/route";
import type { ApiEnv } from "./api-env";

// Only names and codes: an error message can repeat amounts, notes or other request contents.
function findFailure(context: Context<ApiEnv>) {
  const { error, res } = context;
  // An expected failure is a normal answer. An error line would show up in Cloudflare's Issues.
  if (!error || res.status < 500) return context.get("failure");
  return isAPIError(error) ? `${error.name} ${error.body?.code ?? ""}`.trim() : error.name;
}

export const logRequest: MiddlewareHandler<ApiEnv> = async (context, next) => {
  const startedAt = performance.now();
  await next();

  const line = {
    requestId: context.get("requestId"),
    method: context.req.method,
    // The pattern, such as /api/expenses/:id. The real address can hold private values.
    route: routePath(context, -1),
    status: context.res.status,
    userId: context.get("person")?.userId,
    householdId: context.get("person")?.member?.householdId,
    durationMs: Math.round(performance.now() - startedAt),
  };

  const cause = findFailure(context);
  if (cause) console.error({ ...line, cause });
  else console.log(line);
};
