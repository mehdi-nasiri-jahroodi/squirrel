import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { createTestServer } from "@cloudflare/test-server";
import { apiErrorSchema } from "@squirrel/schemas";

const migrations = { dir: `${import.meta.dir}/../../../migrations` };
const server = createTestServer({
  workers: [{ projectDir: `${import.meta.dir}/../../../../web` }],
});

beforeAll(async () => {
  await server.listen();
});
afterEach(async () => {
  await server.reset();
});
afterAll(async () => {
  await server.close();
});

test("the health address answers ok when the database answers", async () => {
  await server.getWorker().applyD1Migrations("DB", migrations);

  const response = await server.fetch("/api/health");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("the health address answers internal_error when migrations are missing", async () => {
  const response = await server.fetch("/api/health");

  expect(response.status).toBe(500);
  expect(apiErrorSchema.parse(await response.json()).code).toBe("internal_error");
});
