import { inviteSecretSchema, newInviteSchema } from "@squirrel/schemas";
import { Hono } from "hono";
import type { ApiEnv } from "../../shared/api-env";
import { type HouseholdEnv, requireOwner, requireUser } from "../../shared/household-check";
import { readBody } from "../../shared/read-body";
import { acceptInvite, cancelInvite, createInvite, openInvite } from "./invites.service";

// For the owner, below one household.
export const householdInviteRoutes = new Hono<HouseholdEnv>()
  .use(requireOwner)
  .post("/", readBody(newInviteSchema), async (context) => {
    const { db, householdId } = context.var;
    return context.json(await createInvite(db, householdId, context.req.valid("json")), 201);
  })
  .delete("/:memberId", async (context) => {
    const { db, householdId } = context.var;
    await cancelInvite(db, householdId, context.req.param("memberId"));
    return context.body(null, 204);
  });

// For the person who has the link. The secret is in the body, because addresses can end up in logs.
export const inviteRoutes = new Hono<ApiEnv>()
  .post("/open", readBody(inviteSecretSchema), async (context) => {
    const { db, person } = context.var;
    return context.json(await openInvite(db, context.req.valid("json").secret, person?.userId));
  })
  .post("/accept", requireUser, readBody(inviteSecretSchema), async (context) => {
    const { db, userId } = context.var;
    return context.json(await acceptInvite(db, context.req.valid("json").secret, userId));
  });
