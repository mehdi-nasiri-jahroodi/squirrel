import type { MemberRole } from "@squirrel/schemas";
import { and, eq, isNull } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import type { Db } from "../db/client";
import { member } from "../db/schema";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";

// The part of an address that names the household.
const HOUSEHOLD_PARAM = "householdId";

type UserEnv = ApiEnv & { Variables: { userId: string } };
export type HouseholdEnv = UserEnv & {
  Variables: { householdId: string; memberId: string; role: MemberRole | null };
};

// For the few routes that belong to no household.
export const requireUser = createMiddleware<UserEnv>(async (context, next) => {
  const person = context.get("person");
  if (!person) throw new AppError("not_signed_in");

  context.set("userId", person.userId);
  await next();
});

export async function findOwnMembership(db: Db, householdId: string, userId: string) {
  const [found] = await db
    .select({ id: member.id, householdId: member.householdId, role: member.role })
    .from(member)
    .where(
      and(
        eq(member.householdId, householdId),
        eq(member.userId, userId),
        isNull(member.archivedAt),
      ),
    );
  return found;
}

// For every address below /households/:householdId. The address only says which household is meant.
// Routes use the ID from here, after it is proven that the person belongs to it. A household of
// others fails exactly like one that does not exist.
export const requireHousehold = createMiddleware<HouseholdEnv>(async (context, next) => {
  const person = context.get("person");
  if (!person) throw new AppError("not_signed_in");

  const asked = context.req.param(HOUSEHOLD_PARAM);
  const own = asked && (await findOwnMembership(context.var.db, asked, person.userId));
  if (!own) throw new AppError("household_not_found");

  context.set("userId", person.userId);
  context.set("householdId", own.householdId);
  context.set("memberId", own.id);
  context.set("role", own.role);
  await next();
});

// After requireHousehold, for what an editor may not do.
export const requireOwner = createMiddleware<HouseholdEnv>(async (context, next) => {
  if (context.get("role") !== "owner") throw new AppError("owner_only");
  await next();
});
