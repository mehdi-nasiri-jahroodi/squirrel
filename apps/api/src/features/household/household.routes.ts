import { newHouseholdSchema } from "@squirrel/schemas";
import { Hono } from "hono";
import type { ApiEnv } from "../../shared/api-env";
import { requireUser } from "../../shared/household-check";
import { readBody } from "../../shared/read-body";
import { createHousehold } from "./household.service";

export const householdRoutes = new Hono<ApiEnv>().post(
  "/",
  requireUser,
  readBody(newHouseholdSchema),
  async (context) => {
    const { db, userId } = context.var;
    return context.json(await createHousehold(db, userId, context.req.valid("json")), 201);
  },
);
