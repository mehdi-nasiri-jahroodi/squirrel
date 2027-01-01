import { Hono } from "hono";
import { authRoutes } from "./features/auth/auth.routes";
import { expenseRoutes } from "./features/expenses/expenses.routes";
import { healthRoutes } from "./features/health/health.routes";
import { householdRoutes, newHouseholdRoutes } from "./features/household/household.routes";
import { meRoutes } from "./features/household/me.routes";
import { householdInviteRoutes, inviteRoutes } from "./features/members/invites.routes";
import { memberRoutes } from "./features/members/members.routes";
import type { ApiEnv } from "./shared/api-env";
import { type HouseholdEnv, requireHousehold } from "./shared/household-check";

// Everything that belongs to one household goes in here. The check stands once, before all of it,
// so a new route cannot forget it.
const oneHouseholdRoutes = new Hono<HouseholdEnv>()
  .use(requireHousehold)
  .route("/", householdRoutes)
  .route("/expenses", expenseRoutes)
  .route("/members", memberRoutes)
  .route("/invites", householdInviteRoutes);

// Every address under /api. packages/api-client knows them through this type.
export const apiRoutes = new Hono<ApiEnv>()
  .route("/health", healthRoutes)
  .route("/auth", authRoutes)
  .route("/me", meRoutes)
  .route("/invites", inviteRoutes)
  .route("/households", newHouseholdRoutes)
  .route("/households/:householdId", oneHouseholdRoutes);
export type ApiRoutes = typeof apiRoutes;
