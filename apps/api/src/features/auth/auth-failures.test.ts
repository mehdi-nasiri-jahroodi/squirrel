import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  type Mock,
  spyOn,
  test,
} from "bun:test";
import type { D1Database } from "@cloudflare/workers-types";
import { createApp } from "../../app";
import {
  buildBindings,
  createApiServer,
  createPasswordHasher,
  migrateDatabase,
  TEST_SETTINGS,
} from "../../testing/api-server";
import {
  createSignInClient,
  failOnQuery,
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

// What is left when a request stops after saving the person and before saving how they sign in.
function leaveUnfinished(email: string, createdAt: number) {
  return database
    .prepare(
      "INSERT INTO user (id, name, email, created_at, updated_at) VALUES (?, 'Kim', ?, ?, ?)",
    )
    .bind(`unfinished-${email}`, email, createdAt, createdAt)
    .run();
}

test("Google's answer works only in the browser that asked", async () => {
  const withoutCookie = await client.signInWithGoogle("stolen@example.com", { cookie: "" });

  expect(withoutCookie.headers.get("Location")).toContain("/sign-in?error=state_mismatch");
  expect(await client.readPerson(readCookies(withoutCookie))).toBeNull();
  expect(await client.countUsers("stolen@example.com")).toBe(0);
});

test("a database failure during the Google sign-in is logged without the query", async () => {
  const response = await client.signInWithGoogle("broken@example.com", {
    changes: { DB: failOnQuery(database, 'insert into "session"') },
  });

  expect(response.status).toBe(302);
  expect(response.headers.get("Location")).toContain("/sign-in?error=");
  expect(errorLog.mock.calls).toEqual([
    [expect.objectContaining({ cause: expect.stringContaining("GoogleSignIn") })],
  ]);
  expect(JSON.stringify([...log.mock.calls, ...errorLog.mock.calls])).not.toContain("insert");
});

test("a failure at Google is logged as an error, but not with text from the address", async () => {
  await client.signInWithGoogle("down@example.com", { answer: "error=private-text" });

  expect(errorLog.mock.calls).toEqual([[expect.objectContaining({ cause: "GoogleSignIn other" })]]);
});

test("a cancelled sign-in is not an error in the log", async () => {
  await client.signInWithGoogle("cancelled@example.com", { answer: "error=access_denied" });

  expect(errorLog).not.toHaveBeenCalled();
});

test.each(["GET", "HEAD"])(
  "a %s request nobody meant leads to the sign-in page",
  async (method) => {
    const response = await createApp().request(
      "/api/auth/callback/google?state=a&state=b",
      { method },
      buildBindings({ DB: database }),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toContain("/sign-in?error=");
    expect(errorLog).not.toHaveBeenCalled();
  },
);

test("an interrupted registration can be repeated", async () => {
  await leaveUnfinished("repeat@example.com", 0);

  const response = await client.register("Repeat@example.com");

  expect(response.status).toBe(204);
  expect(await client.countUsers("repeat@example.com")).toBe(1);
});

test("a registration that is still running is not disturbed", async () => {
  await leaveUnfinished("running@example.com", Date.now());

  const response = await client.register("running@example.com");

  expect(await readFailure(response)).toMatchObject({ status: 409, code: "email_taken" });
});

test("a person with a household is never taken for an interrupted registration", async () => {
  await leaveUnfinished("at-home@example.com", 0);
  await database.batch([
    database.prepare(
      "INSERT INTO household (id, name, display_currency, time_zone, created_at, updated_at) VALUES ('home', 'Home', 'EUR', 'Europe/Berlin', 0, 0)",
    ),
    database.prepare(
      "INSERT INTO member (id, household_id, user_id, display_name, type, created_at, updated_at) VALUES ('kim', 'home', 'unfinished-at-home@example.com', 'Kim', 'adult', 0, 0)",
    ),
  ]);

  const response = await client.register("at-home@example.com");

  expect(await readFailure(response)).toMatchObject({ status: 409, code: "email_taken" });
});

test("after an interrupted registration, Google works at the second try", async () => {
  await client.register("finished@example.com");
  await database
    .prepare("UPDATE user SET created_at = 0 WHERE email = 'finished@example.com'")
    .run();
  await leaveUnfinished("second-try@example.com", 0);

  const first = await client.signInWithGoogle("second-try@example.com");
  const second = await client.signInWithGoogle("second-try@example.com");

  expect(first.headers.get("Location")).toBe("/sign-in?error=try_again");
  expect(second.headers.get("Location")).toBe("/");
  expect(await client.countUsers("finished@example.com")).toBe(1);
});

test.each(["register", "sign-in"])(
  "when passwords cannot be hashed, %s answers service_busy and saves nothing",
  async (path) => {
    // The failure repeats the password, to prove that the log does not.
    const fail = async () => {
      throw new Error(`Failed for ${PASSWORD}`);
    };
    const email = `busy-${path}@example.com`;

    const response = await createApp().request(
      `/api/auth/${path}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: TEST_SETTINGS.APP_URL },
        body: JSON.stringify({ name: "Kim", email, password: PASSWORD }),
      },
      buildBindings({
        DB: database,
        PASSWORD_HASHER: createPasswordHasher({ hash: fail, verify: fail }),
      }),
    );

    expect(await readFailure(response)).toMatchObject({ status: 503, code: "service_busy" });
    expect(await client.countUsers(email)).toBe(0);
    expect(errorLog.mock.calls).toEqual([
      [expect.objectContaining({ cause: "PasswordHashingError" })],
    ]);
    expect(JSON.stringify([...log.mock.calls, ...errorLog.mock.calls])).not.toContain(PASSWORD);
  },
);

test("a password that cannot be checked is not taken for a wrong one", async () => {
  await client.register("unchecked@example.com");
  const verify = async () => {
    throw new Error();
  };

  const response = await createApp().request(
    "/api/auth/sign-in",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: TEST_SETTINGS.APP_URL },
      body: JSON.stringify({ email: "unchecked@example.com", password: PASSWORD }),
    },
    buildBindings({
      DB: database,
      PASSWORD_HASHER: createPasswordHasher({ hash: async () => "", verify }),
    }),
  );

  expect(await readFailure(response)).toMatchObject({ status: 503, code: "service_busy" });
  expect(response.headers.getSetCookie()).toBeEmpty();
});

test("signing out fails loudly when the session cannot be deleted", async () => {
  const cookie = readCookies(await client.register("stays@example.com"));

  const response = await createApp().request(
    "/api/auth/sign-out",
    { method: "POST", headers: { Cookie: cookie, Origin: TEST_SETTINGS.APP_URL } },
    buildBindings({ DB: failOnQuery(database, 'delete from "session"') }),
  );

  expect(await readFailure(response)).toMatchObject({ status: 500, code: "internal_error" });
  expect(errorLog).toHaveBeenCalledTimes(1);
});

test("with an https address, the cookie never leaves an encrypted connection", async () => {
  const APP_URL = "https://squirrel.example";
  const response = await createApp().request(
    "/api/auth/google",
    { method: "POST", headers: { Origin: APP_URL } },
    buildBindings({ DB: database, APP_URL }),
  );

  const cookies = response.headers.getSetCookie();
  expect(cookies).not.toBeEmpty();
  for (const cookie of cookies) expect(cookie).toMatch(/^__Secure-.*; Secure/);
});

test.each([
  { setting: "APP_URL", value: "" },
  { setting: "GOOGLE_CLIENT_SECRET", value: "" },
  { setting: "BETTER_AUTH_SECRET", value: "" },
  { setting: "BETTER_AUTH_SECRET", value: "too-short" },
])("with $setting set to '$value', the API refuses to work", async ({ setting, value }) => {
  const response = await createApp().request(
    "/api/health",
    {},
    { ...buildBindings({ DB: database }), [setting]: value },
  );

  expect(response.status).toBe(500);
  expect(errorLog.mock.calls).toEqual([
    [expect.objectContaining({ cause: `SettingError ${setting}` })],
  ]);
});
