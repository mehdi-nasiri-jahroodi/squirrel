import { expect, test } from "bun:test";
import { loadAnswer, RequestError, sendRequest, shouldRetry } from "./request-error";

const fail = (request: Promise<unknown>) => request.catch((error: unknown) => error);
const answerWith = (response: Response) => Promise.resolve(response);

test("a successful answer is passed on", async () => {
  expect(await loadAnswer(answerWith(Response.json({ name: "Alex" })))).toEqual({ name: "Alex" });
});

test("a failure holds the code, the request ID and the wrong field", async () => {
  const answer = { code: "invalid_input", requestId: "a1b2", field: "email" };

  const error = await fail(sendRequest(answerWith(Response.json(answer, { status: 400 }))));

  expect(error).toBeInstanceOf(RequestError);
  expect(error).toMatchObject(answer);
});

test("a conflict holds the current entry", async () => {
  const answer = { code: "edit_conflict", requestId: "a1b2", details: { version: 2 } };

  const error = await fail(sendRequest(answerWith(Response.json(answer, { status: 409 }))));

  expect(error).toMatchObject(answer);
});

test("a code this version does not know keeps its request ID", async () => {
  const answer = { code: "from_the_future", requestId: "a1b2" };

  const error = await fail(sendRequest(answerWith(Response.json(answer, { status: 409 }))));

  expect(error).toMatchObject({ code: "internal_error", requestId: "a1b2" });
});

test.each([
  { name: "a request that Cloudflare stopped", status: 503, code: "service_busy" },
  { name: "any other answer without our shape", status: 502, code: "internal_error" },
])("$name becomes $code", async ({ status, code }) => {
  const page = new Response("<html>error code: 1102</html>", { status });

  expect(await fail(sendRequest(answerWith(page)))).toMatchObject({ code, requestId: undefined });
});

test("no connection, or the page of a public Wi-Fi, becomes no_connection", async () => {
  const offline = await fail(loadAnswer(Promise.reject(new TypeError("Failed to fetch"))));
  const publicWifi = await fail(loadAnswer(answerWith(new Response("<html>Welcome</html>"))));

  expect(offline).toBeInstanceOf(RequestError);
  expect(offline).toMatchObject({ code: "no_connection" });
  expect(publicWifi).toMatchObject({ code: "no_connection" });
});

test("only a failure that can pass is tried again, three times at most", () => {
  expect(shouldRetry(0, new RequestError("not_signed_in"))).toBe(false);
  expect(shouldRetry(0, new RequestError("too_many_requests"))).toBe(false);
  expect(shouldRetry(2, new RequestError("no_connection"))).toBe(true);
  expect(shouldRetry(3, new RequestError("no_connection"))).toBe(false);
});
