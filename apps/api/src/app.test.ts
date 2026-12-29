import { expect, spyOn, test } from "bun:test";
import { apiErrorSchema } from "@squirrel/schemas";
import { createApp } from "./app";

// Safe assertion: no request in this file reaches the database.
const env = { DB: {} as D1Database };

test("an unknown address answers in the shared error shape", async () => {
  const response = await createApp().request("/api/unknown", {}, env);

  expect(response.status).toBe(404);
  expect(apiErrorSchema.parse(await response.json()).code).toBe("not_found");
});

test("a caller cannot choose the request ID", async () => {
  const response = await createApp().request(
    "/api/unknown",
    { headers: { "X-Request-Id": "chosen-by-caller" } },
    env,
  );

  const { requestId } = apiErrorSchema.parse(await response.json());
  expect(requestId).not.toBe("");
  expect(requestId).not.toBe("chosen-by-caller");
});

test("an unexpected failure keeps its message out of the answer and the log", async () => {
  const log = spyOn(console, "error").mockImplementation(() => {});
  const app = createApp();
  app.get("/api/failure", () => {
    throw new Error("private detail");
  });

  const response = await app.request("/api/failure", {}, env);
  const body = await response.text();
  const logged = JSON.stringify(log.mock.calls);
  log.mockRestore();

  const error = apiErrorSchema.parse(JSON.parse(body));
  expect(response.status).toBe(500);
  expect(error.code).toBe("internal_error");
  expect(logged).toContain(error.requestId);
  expect(body + logged).not.toContain("private detail");
});
