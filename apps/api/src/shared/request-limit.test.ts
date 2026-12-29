import { afterAll, beforeAll, expect, test } from "bun:test";
import { createTestServer } from "@cloudflare/test-server";
import { apiErrorSchema } from "@squirrel/schemas";
import config from "../../../web/cloudflare.config";

const { limit } = config.worker.env.SIGNED_OUT_LIMIT.simple;

const server = createTestServer({
  workers: [{ projectDir: `${import.meta.dir}/../../../web` }],
});

beforeAll(async () => {
  await server.listen();
});
afterAll(async () => {
  await server.close();
});

test("too many requests in a minute are refused with too_many_requests", async () => {
  const statuses: number[] = [];
  for (let sent = 0; sent < limit; sent++) {
    statuses.push((await server.fetch("/api/unknown")).status);
  }
  const refused = await server.fetch("/api/unknown");

  expect(statuses).not.toContain(429);
  expect(refused.status).toBe(429);
  expect(apiErrorSchema.parse(await refused.json()).code).toBe("too_many_requests");
});
