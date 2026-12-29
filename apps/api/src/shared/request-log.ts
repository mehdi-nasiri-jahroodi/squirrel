import type { MiddlewareHandler } from "hono";
import { routePath } from "hono/route";
import type { ApiEnv } from "./api-env";

export const logRequest: MiddlewareHandler<ApiEnv> = async (context, next) => {
  const startedAt = performance.now();
  await next();

  const line = {
    requestId: context.get("requestId"),
    method: context.req.method,
    // The pattern, such as /api/expenses/:id. The real address can hold private values.
    route: routePath(context, -1),
    status: context.res.status,
    durationMs: Math.round(performance.now() - startedAt),
  };

  if (context.error) {
    // Only the name: an error message can repeat amounts, notes or other request contents.
    console.error({ ...line, cause: context.error.name });
  } else {
    console.log(line);
  }
};
