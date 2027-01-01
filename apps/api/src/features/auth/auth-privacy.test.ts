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
import { createApiServer, migrateDatabase } from "../../testing/api-server";
import { GOOGLE_CODE } from "../../testing/fake-google";
import { createSignInClient, NAME, PASSWORD, readCookies } from "../../testing/sign-in-client";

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

test("the database keeps no Google token, picture, IP address or browser name", async () => {
  // Once and twice, because a second sign-in changes what the first one saved.
  await client.signInWithGoogle("once@example.com");
  await client.signInWithGoogle("private@example.com");
  await client.signInWithGoogle("private@example.com");

  const tables = await Promise.all(
    ["user", "account", "session", "verification"].map((table) =>
      database.prepare(`SELECT * FROM ${table}`).all(),
    ),
  );
  const saved = JSON.stringify(tables.map(({ results }) => results));

  expect(saved).toContain("private@example.com");
  for (const secret of ["private-access-token", "private-refresh-token", "private-picture"]) {
    expect(saved).not.toContain(secret);
  }
  expect(saved).not.toContain("private-browser");
  expect(saved).not.toContain("203.0.113.7");
  expect(saved).not.toContain("signature");
  expect(saved).not.toContain(PASSWORD);
});

test("no log line holds a name, address, password, cookie or Google's code", async () => {
  const cookies = readCookies(await client.register("logged@example.com"));
  await client.register("logged@example.com");
  await client.signIn("logged@example.com", "wrong-password");
  await client.askWhoIsSignedIn(cookies);
  const googleCookies = readCookies(await client.signInWithGoogle("logged-google@example.com"));

  const logged = JSON.stringify([...log.mock.calls, ...errorLog.mock.calls]);

  expect(log.mock.calls.length).toBe(6);
  expect(logged).toContain("/api/auth/callback/google");
  const secrets = [cookies, googleCookies].flatMap((text) => text.split("; "));
  for (const secret of [NAME, "logged", PASSWORD, "wrong-password", GOOGLE_CODE]) {
    expect(logged).not.toContain(secret);
  }
  for (const cookie of secrets) expect(logged).not.toContain(cookie.split("=")[1] || "no value");
});

test("the log line of a signed-in person holds their user ID", async () => {
  const cookie = readCookies(await client.register("line@example.com"));
  log.mockClear();

  const person = await client.readPerson(cookie);

  expect(person).toMatchObject({ userId: expect.any(String) });
  expect(log.mock.calls).toEqual([
    [expect.objectContaining({ userId: expect.any(String), route: "/api/trial" })],
  ]);
});

test("signed-in people are counted by user, everyone else by IP address", async () => {
  const cookie = readCookies(await client.register("counted@example.com"));
  const keys: string[] = [];
  const count = (name: string) => ({
    limit: async ({ key = "" }: { key?: string }) => {
      keys.push(name, key);
      return { success: true };
    },
  });
  const counters = {
    SIGN_IN_LIMIT: count("sign-in"),
    USER_LIMIT: count("user"),
    SIGNED_OUT_LIMIT: count("signed-out"),
  };

  // Safe assertion: the trial route answers with the person, who is signed in here.
  const person = (await (await client.askWhoIsSignedIn(cookie, counters)).json()) as {
    userId: string;
  };
  await client.askWhoIsSignedIn("", counters);
  await client.askWhoIsSignedIn("better-auth.session_token=invented.value", counters);

  expect(keys).toEqual([
    ...["user", person.userId],
    ...["signed-out", "203.0.113.7"],
    ...["signed-out", "203.0.113.7"],
  ]);
});
