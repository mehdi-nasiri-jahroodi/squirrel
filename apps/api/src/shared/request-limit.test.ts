import { afterAll, beforeAll, expect, test } from "bun:test";
import { apiErrorSchema } from "@squirrel/schemas";
import config from "../../../web/cloudflare.config";
import { createApiServer } from "../testing/api-server";

const { SIGNED_OUT_LIMIT, SIGN_IN_LIMIT } = config.worker.env;

const server = createApiServer();

beforeAll(async () => {
  await server.listen();
});
afterAll(async () => {
  await server.close();
});

test.each([
  { path: "/api/unknown", limit: SIGNED_OUT_LIMIT.simple.limit },
  { path: "/api/auth/unknown", limit: SIGN_IN_LIMIT.simple.limit },
])(
  "after $limit requests in a minute, $path answers too_many_requests",
  async ({ path, limit }) => {
    const statuses: number[] = [];
    for (let sent = 0; sent < limit; sent++) statuses.push((await server.fetch(path)).status);
    const refused = await server.fetch(path);

    expect(statuses).not.toContain(429);
    expect(refused.status).toBe(429);
    expect(apiErrorSchema.parse(await refused.json()).code).toBe("too_many_requests");
  },
);
