import { registerSchema, signInSchema } from "@squirrel/schemas";
import { Hono } from "hono";
import type { ApiEnv } from "../../shared/api-env";
import { passOnCookies } from "../../shared/pass-on-cookies";
import { readBody } from "../../shared/read-body";
import { finishGoogleSignIn } from "./google-callback";
import { register, signIn, signOut, startGoogleSignIn } from "./auth.service";

// Better Auth has many more addresses. Only these five are open.
export const authRoutes = new Hono<ApiEnv>()
  .post("/register", readBody(registerSchema), async (context) => {
    passOnCookies(
      context,
      await register(context.var.db, context.var.auth, context.req.valid("json")),
    );
    return context.body(null, 204);
  })
  .post("/sign-in", readBody(signInSchema), async (context) => {
    passOnCookies(context, await signIn(context.var.auth, context.req.valid("json")));
    return context.body(null, 204);
  })
  .post("/google", async (context) => {
    const { headers, url } = await startGoogleSignIn(context.var.auth);
    passOnCookies(context, headers);
    return context.json({ url });
  })
  .get("/callback/google", async (context) => {
    const { db, auth } = context.var;
    const { answer, failure } = await finishGoogleSignIn(db, auth, context.req.raw);
    if (failure) context.set("failure", failure);
    return answer;
  })
  .post("/sign-out", async (context) => {
    passOnCookies(context, await signOut(context.var.auth, context.req.raw.headers));
    return context.body(null, 204);
  });
