import type { RequestIdVariables } from "hono/request-id";
import type { Db } from "../db/client";

export type ApiEnv = {
  Bindings: { DB: D1Database; SIGNED_OUT_LIMIT: RateLimit };
  Variables: RequestIdVariables & { db: Db };
};
