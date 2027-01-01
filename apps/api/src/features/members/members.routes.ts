import { memberToAddSchema } from "@squirrel/schemas";
import { Hono } from "hono";
import { type HouseholdEnv, requireOwner } from "../../shared/household-check";
import { readBody } from "../../shared/read-body";
import { addMember, removeAccess } from "./members.service";

export const memberRoutes = new Hono<HouseholdEnv>()
  .use(requireOwner)
  .post("/", readBody(memberToAddSchema), async (context) => {
    const { db, householdId } = context.var;
    return context.json(await addMember(db, householdId, context.req.valid("json")), 201);
  })
  .delete("/:memberId/access", async (context) => {
    const { db, householdId } = context.var;
    await removeAccess(db, householdId, context.req.param("memberId"));
    return context.body(null, 204);
  });
