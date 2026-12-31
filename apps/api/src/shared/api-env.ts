import type { RequestIdVariables } from "hono/request-id";
import type { Db } from "../db/client";

export type SignedInPerson = {
  userId: string;
  // Empty until the person has set up a household.
  member: { id: string; householdId: string } | null;
};

export type ApiEnv = {
  Bindings: { DB: D1Database; SIGNED_OUT_LIMIT: RateLimit };
  Variables: RequestIdVariables & { db: Db; person?: SignedInPerson };
};
