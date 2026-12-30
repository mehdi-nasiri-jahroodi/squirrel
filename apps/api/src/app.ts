import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { createDb } from "./db/client";
import { healthRoutes } from "./features/health/health.routes";
import type { ApiEnv } from "./shared/api-env";
import { answerNotFound, answerUnexpectedError } from "./shared/error-answers";
import { limitRequests } from "./shared/request-limit";
import { logRequest } from "./shared/request-log";

export function createApp() {
  const app = new Hono<ApiEnv>();

  // No header name: a caller must not choose the ID that ends up in our logs.
  app.use(requestId({ headerName: "" }));
  app.use(logRequest);
  app.use(limitRequests);
  app.use(async (context, next) => {
    context.set("db", createDb(context.env.DB));
    await next();
  });
  app.notFound(answerNotFound);
  app.onError(answerUnexpectedError);

  app.route("/api/health", healthRoutes);

  // Temporary: proves that a failure appears in Cloudflare's Issues. Phase 0 removes it again.
  app.get("/api/test-failure", () => {
    throw new Error("Deliberate failure");
  });

  return app;
}
