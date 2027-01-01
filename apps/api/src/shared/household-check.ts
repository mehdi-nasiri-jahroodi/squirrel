import { createMiddleware } from "hono/factory";
import type { ApiEnv } from "./api-env";
import { AppError } from "./app-error";

type HouseholdEnv = { Variables: { householdId: string; memberId: string } };

// For the few routes a person needs before having a household.
export const requireUser = createMiddleware<ApiEnv & { Variables: { userId: string } }>(
  async (context, next) => {
    const person = context.get("person");
    if (!person) throw new AppError("not_signed_in");

    context.set("userId", person.userId);
    await next();
  },
);

// For every other route. The household comes only from here, never from the request.
export const requireHousehold = createMiddleware<ApiEnv & HouseholdEnv>(async (context, next) => {
  const person = context.get("person");
  if (!person) throw new AppError("not_signed_in");
  if (!person.member) throw new AppError("no_household");

  context.set("householdId", person.member.householdId);
  context.set("memberId", person.member.id);
  await next();
});
