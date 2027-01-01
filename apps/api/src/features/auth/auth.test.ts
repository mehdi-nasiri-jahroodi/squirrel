import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  type Mock,
  mock,
  spyOn,
  test,
} from "bun:test";
import type { D1Database } from "@cloudflare/workers-types";
import { createApp } from "../../app";
import {
  buildBindings,
  createApiServer,
  migrateDatabase,
  TEST_SETTINGS,
} from "../../testing/api-server";
import {
  createSignInClient,
  PASSWORD,
  readCookies,
  readFailure,
} from "../../testing/sign-in-client";

const server = createApiServer();
let database: D1Database;
let client: ReturnType<typeof createSignInClient>;
let log: Mock<typeof console.log>;
let errorLog: Mock<typeof console.error>;

beforeAll(async () => {
  await server.listen();
  database = await migrateDatabase(server);
  client = createSignInClient(database);
});
beforeEach(() => {
  log = spyOn(console, "log").mockImplementation(() => {});
  errorLog = spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
  errorLog.mockRestore();
});
afterAll(async () => {
  await server.close();
});

test("registering signs the person in, without a household", async () => {
  const response = await client.register("new@example.com");
  const person = await client.readPerson(readCookies(response));

  expect(response.status).toBe(204);
  expect(person).toEqual({ userId: expect.any(String), member: null });
});

test("the cookie is out of reach for scripts and other websites, and lasts 30 days", async () => {
  const [cookie] = (await client.register("cookie@example.com")).headers.getSetCookie();

  expect(cookie).toContain("HttpOnly");
  expect(cookie).toContain("SameSite=Lax");
  expect(cookie).toContain(`Max-Age=${30 * 24 * 60 * 60}`);
});

test("a registered person signs in again, whatever the capitals of the address", async () => {
  await client.register("again@example.com");

  const response = await client.signIn("Again@Example.com");

  expect(response.status).toBe(204);
  expect(await client.readPerson(readCookies(response))).not.toBeNull();
});

test("a wrong password and an unknown address get the same answer", async () => {
  await client.register("known@example.com");

  const wrongPassword = await readFailure(
    await client.signIn("known@example.com", "wrong-password"),
  );
  const unknownAddress = await readFailure(await client.signIn("unknown@example.com"));

  expect(wrongPassword).toEqual({ status: 401, code: "wrong_credentials", field: undefined });
  expect(unknownAddress).toEqual(wrongPassword);
});

test("an address that has a login cannot be registered again", async () => {
  await client.register("taken@example.com");

  const failure = await readFailure(await client.register("taken@example.com"));

  expect(failure).toMatchObject({ status: 409, code: "email_taken" });
});

test.each([
  { field: "name", change: { name: " " } },
  { field: "email", change: { email: "no-address" } },
  { field: "password", change: { password: "too-short" } },
])("registering with a wrong $field names the field and saves nothing", async (row) => {
  const correct = { name: "Kim", email: "wrong@example.com", password: PASSWORD };

  const response = await client.post("/api/auth/register", { body: { ...correct, ...row.change } });

  expect(await readFailure(response)).toEqual({
    status: 400,
    code: "invalid_input",
    field: row.field,
  });
  expect(await client.countUsers("wrong@example.com")).toBe(0);
});

test("a body that is not JSON answers invalid_input", async () => {
  const response = await createApp().request(
    "/api/auth/sign-in",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: TEST_SETTINGS.APP_URL },
      body: "{",
    },
    buildBindings({ DB: database }),
  );

  expect(await readFailure(response)).toMatchObject({ status: 400, code: "invalid_input" });
});

test("after signing out, the old cookie no longer works", async () => {
  const cookie = readCookies(await client.register("leaving@example.com"));

  const response = await client.post("/api/auth/sign-out", { cookie });

  expect(response.status).toBe(204);
  expect(await client.readPerson(cookie)).toBeNull();
});

test("a session used after a day is renewed, and so is its cookie", async () => {
  const cookie = readCookies(await client.register("daily@example.com"));
  const fresh = await client.askWhoIsSignedIn(cookie);
  const inFiveDays = Date.now() + 5 * 24 * 60 * 60 * 1000;
  await database
    .prepare(
      "UPDATE session SET expires_at = ? WHERE user_id = (SELECT id FROM user WHERE email = 'daily@example.com')",
    )
    .bind(inFiveDays)
    .run();

  const renewed = await client.askWhoIsSignedIn(cookie);

  expect(fresh.headers.getSetCookie()).toEqual([]);
  expect(renewed.headers.getSetCookie().join()).toContain(`Max-Age=${30 * 24 * 60 * 60}`);
});

test("Google signs in a new person and then the same one again", async () => {
  const first = await client.signInWithGoogle("google@example.com");
  const second = await client.signInWithGoogle("google@example.com");
  const people = [
    await client.readPerson(readCookies(first)),
    await client.readPerson(readCookies(second)),
  ];

  expect(first.headers.get("Location")).toBe("/");
  expect(people[0]).toEqual({ userId: expect.any(String), member: null });
  expect(people[1]).toEqual(people[0]);
  expect(await client.countUsers("google@example.com")).toBe(1);
});

test("Google and a password never share one address", async () => {
  await client.register("password-first@example.com");
  await client.signInWithGoogle("google-first@example.com");

  const google = await client.signInWithGoogle("password-first@example.com");
  const password = await readFailure(await client.register("google-first@example.com"));

  expect(google.headers.get("Location")).toContain("/sign-in?error=account_not_linked");
  expect(await client.readPerson(readCookies(google))).toBeNull();
  expect(password).toMatchObject({ status: 409, code: "email_taken" });
});

test("a cancelled sign-in leads back to the sign-in page", async () => {
  const response = await client.signInWithGoogle("cancelled@example.com", {
    answer: "error=access_denied",
  });

  expect(response.headers.get("Location")).toContain("/sign-in?error=access_denied");
  expect(await client.countUsers("cancelled@example.com")).toBe(0);
});

test("an answer from Google that nobody asked for is refused", async () => {
  const response = await createApp().request(
    "/api/auth/callback/google?code=stolen&state=invented",
    {},
    buildBindings({ DB: database }),
  );

  expect(response.status).toBe(302);
  expect(response.headers.get("Location")).toContain("/sign-in?error=");
});

test.each(["https://other.example", ""])(
  "a change sent from the website '%s' is refused",
  async (origin) => {
    const body = { name: "Kim", email: "other@example.com", password: PASSWORD };

    const response = await client.post("/api/auth/register", { body, origin });

    expect(await readFailure(response)).toMatchObject({ status: 403, code: "wrong_origin" });
    expect(await client.countUsers("other@example.com")).toBe(0);
  },
);

test("the built Worker registers a person, who can then sign in only with the password", async () => {
  const send = (path: string, body: object) =>
    server.fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: TEST_SETTINGS.APP_URL },
      body: JSON.stringify(body),
    });
  const email = "built@example.com";

  const registered = await send("/api/auth/register", { name: "Kim", email, password: PASSWORD });
  const signedIn = await send("/api/auth/sign-in", { email, password: PASSWORD });
  const wrong = await send("/api/auth/sign-in", { email, password: "another-password" });

  expect(registered.status).toBe(204);
  expect(signedIn.status).toBe(204);
  expect(await readFailure(wrong)).toMatchObject({ status: 401, code: "wrong_credentials" });
});

// A request that hashes the password itself is stopped by the limit of the free plan.
test("on the public address, a Durable Object in the EU hashes and checks every password", async () => {
  const APP_URL = "https://squirrel.example";
  const hash = mock(async (_password: string) => "invented-hash");
  const verify = mock(async (_attempt: object) => true);
  const jurisdiction = mock((_region: string) => ({ getByName: () => ({ hash, verify }) }));
  const getByName = mock((_name: string) => ({ hash, verify }));
  const bindings = buildBindings({
    DB: database,
    APP_URL,
    PASSWORD_HASHER: { getByName, jurisdiction },
  });
  const send = (path: string, body: object) =>
    createApp().request(
      path,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: APP_URL },
        body: JSON.stringify(body),
      },
      bindings,
    );
  const email = "hashed@example.com";

  await send("/api/auth/register", { name: "Kim", email, password: PASSWORD });
  await send("/api/auth/sign-in", { email, password: PASSWORD });

  expect(hash).toHaveBeenCalledWith(PASSWORD);
  expect(verify).toHaveBeenCalledWith({ hash: "invented-hash", password: PASSWORD });
  expect(jurisdiction.mock.calls).toEqual([["eu"], ["eu"]]);
  expect(getByName).not.toHaveBeenCalled();
});

test.each([
  "/api/dev/sign-in",
  "/api/auth/sign-up/email",
  "/api/auth/update-user",
  "/api/auth/change-password",
])("the built Worker does not know %s", async (path) => {
  const response = await server.fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: TEST_SETTINGS.APP_URL },
    body: JSON.stringify({ person: "alex" }),
  });

  expect(await readFailure(response)).toMatchObject({
    status: 404,
    code: "not_found",
  });
});
