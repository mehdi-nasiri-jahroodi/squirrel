import type { MiddlewareHandler } from "hono";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";

const READING_METHODS = ["GET", "HEAD", "OPTIONS"];

// Another website could make the browser of a signed-in person send a request. Browsers name the
// website in Origin, and a page cannot change that. Hono's own csrf check skips JSON.
export const refuseOtherOrigins: MiddlewareHandler<ApiEnv> = async (context, next) => {
  const isReading = READING_METHODS.includes(context.req.method);
  if (!isReading && context.req.header("Origin") !== new URL(context.env.APP_URL).origin) {
    throw new AppError("wrong_origin");
  }
  await next();
};
