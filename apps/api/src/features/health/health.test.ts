import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { apiErrorSchema } from "@squirrel/schemas";
import { createApiServer, migrateDatabase } from "../../testing/api-server";

const server = createApiServer();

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
  await migrateDatabase(server);

  const response = await server.fetch("/api/health");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("the health address answers internal_error when migrations are missing", async () => {
  const response = await server.fetch("/api/health");

  expect(response.status).toBe(500);
  expect(apiErrorSchema.parse(await response.json()).code).toBe("internal_error");
});
