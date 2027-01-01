import { betterAuth } from "better-auth/minimal";
import { testUtils } from "better-auth/plugins";
import { Hono } from "hono";
import { z } from "zod";
import { ALEX, NOOR, ROBIN } from "../../db/seed";
import type { ApiEnv } from "../../shared/api-env";
import { buildAuthOptions } from "../../shared/auth";
import { readBody } from "../../shared/read-body";

// Signs in as a person of the sample data, without a password. app.ts leaves it out of the live
// build, and a test proves that. Everything is inside the function, so the build can drop it all.
export function createDevSignInRoutes() {
  const sampleUserIds = { alex: ALEX.userId, robin: ROBIN.userId, noor: NOOR.userId };
  const sampleSignInSchema = z.object({ person: z.enum(["alex", "robin", "noor"]) });

  return new Hono<ApiEnv>().post("/", readBody(sampleSignInSchema), async (context) => {
    const auth = betterAuth({
      ...buildAuthOptions(context.var.db, context.env),
      plugins: [testUtils()],
    });
    const { test } = await auth.$context;
    const cookies = await test.getCookies({
      userId: sampleUserIds[context.req.valid("json").person],
    });
    for (const { name, value } of cookies) {
      context.header("Set-Cookie", `${name}=${value}; Path=/; HttpOnly; SameSite=Lax`, {
        append: true,
      });
    }
    return context.body(null, 204);
  });
}
