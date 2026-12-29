import { Hono } from "hono";
import type { ApiEnv } from "../../shared/api-env";
import { getHealth } from "./health.service";

export const healthRoutes = new Hono<ApiEnv>().get("/", async (context) =>
  context.json(await getHealth(context.get("db"))),
);
