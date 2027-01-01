import { eq } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import type { Db } from "../db/client";
import { member } from "../db/schema";
import type { ApiEnv } from "./api-env";
import { passOnCookies } from "./pass-on-cookies";

async function findMemberOfUser(db: Db, userId: string) {
  const [found] = await db
    .select({ id: member.id, householdId: member.householdId })
    .from(member)
    .where(eq(member.userId, userId));
  return found ?? null;
}

// Finds out who is asking. It refuses nobody: that is up to requireUser and requireHousehold.
export const readSession: MiddlewareHandler<ApiEnv> = async (context, next) => {
  const { headers, response } = await context.var.auth.api.getSession({
    headers: context.req.raw.headers,
    returnHeaders: true,
  });
  // Once a day the session is renewed. Without the new cookie, the browser would still sign the
  // person out 30 days after the first sign-in.
  passOnCookies(context, headers);

  if (response) {
    const userId = response.user.id;
    context.set("person", { userId, member: await findMemberOfUser(context.var.db, userId) });
  }
  await next();
};
