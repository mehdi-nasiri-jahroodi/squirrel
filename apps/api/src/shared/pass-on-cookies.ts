import type { Context } from "hono";
import type { ApiEnv } from "./api-env";

// Better Auth hands back its cookies as headers. They reach the browser only through our answer.
export function passOnCookies(context: Context<ApiEnv>, headers: Headers) {
  for (const cookie of headers.getSetCookie()) {
    context.header("Set-Cookie", cookie, { append: true });
  }
}
