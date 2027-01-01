import { Hono } from "hono";
import { authRoutes } from "./features/auth/auth.routes";
import { healthRoutes } from "./features/health/health.routes";
import { householdRoutes } from "./features/household/household.routes";
import { meRoutes } from "./features/household/me.routes";
import type { ApiEnv } from "./shared/api-env";

// Every address under /api. packages/api-client knows them through this type.
export const apiRoutes = new Hono<ApiEnv>()
  .route("/health", healthRoutes)
  .route("/auth", authRoutes)
  .route("/me", meRoutes)
  .route("/household", householdRoutes);
export type ApiRoutes = typeof apiRoutes;
