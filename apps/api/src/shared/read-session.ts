import type { MiddlewareHandler } from "hono";
import type { ApiEnv } from "./api-env";
import { passOnCookies } from "./pass-on-cookies";

// Finds out who is asking. It refuses nobody: that is up to requireUser and requireHousehold.
export const readSession: MiddlewareHandler<ApiEnv> = async (context, next) => {
  const { headers, response } = await context.var.auth.api.getSession({
    headers: context.req.raw.headers,
    returnHeaders: true,
  });
  // Once a day the session is renewed. Without the new cookie, the browser would still sign the
  // person out 30 days after the first sign-in.
  passOnCookies(context, headers);

  if (response) context.set("person", { userId: response.user.id });
  await next();
};
