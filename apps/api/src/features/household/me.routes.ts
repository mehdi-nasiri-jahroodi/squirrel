import { Hono } from "hono";
import type { ApiEnv } from "../../shared/api-env";
import { requireUser } from "../../shared/household-check";
import { getMe } from "./household.service";

// The first request of the app. The answer decides which page it opens.
export const meRoutes = new Hono<ApiEnv>().get("/", requireUser, async (context) => {
  const { db, userId, person } = context.var;
  return context.json(await getMe(db, userId, person?.member?.householdId));
});
