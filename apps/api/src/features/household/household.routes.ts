import { newHouseholdSchema } from "@squirrel/schemas";
import { Hono } from "hono";
import type { ApiEnv } from "../../shared/api-env";
import { type HouseholdEnv, requireUser } from "../../shared/household-check";
import { readBody } from "../../shared/read-body";
import { createHousehold, getHousehold } from "./household.service";

export const newHouseholdRoutes = new Hono<ApiEnv>().post(
  "/",
  requireUser,
  readBody(newHouseholdSchema),
  async (context) => {
    const { db, userId } = context.var;
    return context.json(await createHousehold(db, userId, context.req.valid("json")), 201);
  },
);

// Behind requireHousehold, which routes.ts sets for everything below one household.
export const householdRoutes = new Hono<HouseholdEnv>().get("/", async (context) => {
  const { db, householdId, userId } = context.var;
  return context.json(await getHousehold(db, householdId, userId));
});
