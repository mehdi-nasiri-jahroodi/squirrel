import { afterEach, beforeEach, expect, type Mock, spyOn, test } from "bun:test";
import { apiErrorSchema } from "@squirrel/schemas";
import { createApp } from "./app";
import { AppError } from "./shared/app-error";
import { buildBindings, TEST_SETTINGS } from "./testing/api-server";

const refuseAll = { limit: async () => ({ success: false }) };

let log: Mock<typeof console.log>;
let errorLog: Mock<typeof console.error>;

beforeEach(() => {
  log = spyOn(console, "log").mockImplementation(() => {});
  errorLog = spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
  errorLog.mockRestore();
});

test("an unknown address answers in the shared error shape", async () => {
  const response = await createApp().request("/api/unknown", {}, buildBindings());

  expect(response.status).toBe(404);
  expect(apiErrorSchema.parse(await response.json()).code).toBe("not_found");
});

test("a caller cannot choose the request ID", async () => {
  const response = await createApp().request(
    "/api/unknown",
    { headers: { "X-Request-Id": "chosen-by-caller" } },
    buildBindings(),
  );

  const { requestId } = apiErrorSchema.parse(await response.json());
  expect(requestId).not.toBe("");
  expect(requestId).not.toBe("chosen-by-caller");
});

test("a request over the limit is refused before it reaches its route", async () => {
  const app = createApp();
  let reached = false;
  app.get("/api/trial", (context) => {
    reached = true;
    return context.json({});
  });

  const response = await app.request(
    "/api/trial",
    {},
    buildBindings({ SIGNED_OUT_LIMIT: refuseAll }),
  );

  expect(response.status).toBe(429);
  expect(apiErrorSchema.parse(await response.json()).code).toBe("too_many_requests");
  expect(reached).toBe(false);
  expect(log).toHaveBeenCalledTimes(1);
});

test("a request writes one log line without its contents, address or token", async () => {
  const app = createApp();
  app.post("/api/trial/:id", (context) => context.json({ note: "private-answer" }));

  await app.request(
    "/api/trial/private-id?search=private-search",
    {
      method: "POST",
      headers: {
        Origin: TEST_SETTINGS.APP_URL,
        Authorization: "Bearer private-token",
        Cookie: "session=private-cookie",
        "CF-Connecting-IP": "203.0.113.7",
      },
      body: JSON.stringify({ note: "private-note" }),
    },
    buildBindings(),
  );

  expect(log.mock.calls).toEqual([
    [
      {
        requestId: expect.any(String),
        method: "POST",
        route: "/api/trial/:id",
        status: 200,
        durationMs: expect.any(Number),
      },
    ],
  ]);
  expect(errorLog).not.toHaveBeenCalled();
});

test("an unknown address is not written to the log", async () => {
  await createApp().request("/api/private-address", {}, buildBindings());

  expect(log).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(log.mock.calls)).not.toContain("private-address");
});

test("an unexpected failure is found by its request ID, without its message", async () => {
  const app = createApp();
  app.get("/api/failure", () => {
    throw new Error("private detail");
  });

  const response = await app.request("/api/failure", {}, buildBindings());
  const body = await response.text();
  const logged = JSON.stringify(errorLog.mock.calls);

  const error = apiErrorSchema.parse(JSON.parse(body));
  expect(response.status).toBe(500);
  expect(error.code).toBe("internal_error");
  expect(errorLog).toHaveBeenCalledTimes(1);
  expect(log).not.toHaveBeenCalled();
  expect(logged).toContain(error.requestId);
  expect(body + logged).not.toContain("private detail");
});

test("an expected failure answers with its code and is logged as a normal answer", async () => {
  const app = createApp();
  app.get("/api/trial", () => {
    throw new AppError("category_not_found");
  });

  const response = await app.request("/api/trial", {}, buildBindings());

  expect(response.status).toBe(404);
  expect(apiErrorSchema.parse(await response.json()).code).toBe("category_not_found");
  expect(log).toHaveBeenCalledTimes(1);
  expect(errorLog).not.toHaveBeenCalled();
});

test("all IPv6 addresses of one connection share one limit", async () => {
  const keys: (string | undefined)[] = [];
  const SIGNED_OUT_LIMIT = {
    limit: async ({ key }: { key?: string }) => {
      keys.push(key);
      return { success: true };
    },
  };

  for (const address of ["2001:db8:1:2::1", "2001:db8:1:2:ffff::9"]) {
    const headers = { "CF-Connecting-IP": address };
    await createApp().request("/api/unknown", { headers }, buildBindings({ SIGNED_OUT_LIMIT }));
  }

  expect(keys).toEqual(["2001:db8:1:2", "2001:db8:1:2"]);
});
