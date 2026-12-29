import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { healthRoutes } from "./features/health/health.routes";
import type { ApiEnv } from "./shared/api-env";
import { answerNotFound, answerUnexpectedError } from "./shared/error-answers";

export function createApp() {
  const app = new Hono<ApiEnv>();

  // No header name: a caller must not choose the ID that ends up in our logs.
  app.use(requestId({ headerName: "" }));
  app.notFound(answerNotFound);
  app.onError(answerUnexpectedError);

  app.route("/api/health", healthRoutes);

  return app;
}
