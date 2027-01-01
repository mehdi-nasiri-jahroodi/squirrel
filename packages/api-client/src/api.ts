import type { ApiRoutes } from "@squirrel/api/routes";
import { hc } from "hono/client";

// Only the type comes from the API, never its code.
export const api = hc<ApiRoutes>("/api");
