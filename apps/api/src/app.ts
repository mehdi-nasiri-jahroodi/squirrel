import { Hono } from "hono";
import { except } from "hono/combine";
import { requestId } from "hono/request-id";
import { createDb } from "./db/client";
import { authRoutes } from "./features/auth/auth.routes";
import { createDevSignInRoutes } from "./features/dev-sign-in/dev-sign-in.routes";
import { healthRoutes } from "./features/health/health.routes";
import type { ApiEnv } from "./shared/api-env";
import { createAuth } from "./shared/auth";
import { answerError, answerNotFound } from "./shared/error-answers";
import { readSession } from "./shared/read-session";
import { limitRequests } from "./shared/request-limit";
import { logRequest } from "./shared/request-log";
import { refuseOtherOrigins } from "./shared/request-origin";

export function createApp() {
  const app = new Hono<ApiEnv>();

  // No header name: a caller must not choose the ID that ends up in our logs.
  app.use(requestId({ headerName: "" }));
  app.use(logRequest);
  app.use(async (context, next) => {
    const db = createDb(context.env.DB);
    context.set("db", db);
    context.set("auth", createAuth(db, context.env));
    await next();
  });
  app.use(refuseOtherOrigins);
  // Before the limit, because a signed-in person is counted by user and not by IP address.
  app.use(except("/api/auth/*", readSession));
  app.use(limitRequests);
  app.notFound(answerNotFound);
  app.onError(answerError);

  app.route("/api/health", healthRoutes);
  app.route("/api/auth", authRoutes);
  // The build replaces this condition with false and removes the route.
  if (import.meta.env.DEV) app.route("/api/dev/sign-in", createDevSignInRoutes());

  return app;
}
