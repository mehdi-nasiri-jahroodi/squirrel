import type { D1Database, RateLimit } from "@cloudflare/workers-types";
import type { RequestIdVariables } from "hono/request-id";
import type { Db } from "../db/client";
import type { Auth, AuthSettings } from "./auth";

export type SignedInPerson = {
  userId: string;
  // Empty until the person has set up a household.
  member: { id: string; householdId: string } | null;
};

export type Bindings = AuthSettings & {
  DB: D1Database;
  SIGN_IN_LIMIT: RateLimit;
  USER_LIMIT: RateLimit;
  SIGNED_OUT_LIMIT: RateLimit;
};

export type ApiEnv = {
  Bindings: Bindings;
  Variables: RequestIdVariables & {
    db: Db;
    auth: Auth;
    person?: SignedInPerson;
    // Set by a route that fails but still answers normally. The log shows it as an error.
    failure?: string;
  };
};
