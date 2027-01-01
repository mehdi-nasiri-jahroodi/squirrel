import type { MiddlewareHandler } from "hono";
import { routePath } from "hono/route";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";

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

  // An expected failure is a normal answer. An error line would show up in Cloudflare's Issues.
  if (context.error && !(context.error instanceof AppError)) {
    // Only the name: an error message can repeat amounts, notes or other request contents.
    console.error({ ...line, cause: context.error.name });
  } else {
    console.log(line);
  }
};
