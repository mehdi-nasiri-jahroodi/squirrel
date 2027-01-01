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
import { MAX_MEMBERS, type NewHousehold, STARTING_CATEGORY_KEYS } from "@squirrel/schemas";
import { apiRoutes } from "../../routes";
import { createApiServer, migrateDatabase, TEST_SETTINGS } from "../../testing/api-server";
import { createSignInClient, NAME, readCookies, readFailure } from "../../testing/sign-in-client";

const HOME: NewHousehold = {
  name: "Our home",
  displayCurrency: "EUR",
  timeZone: "Europe/Berlin",
  displayName: "Alex",
  otherMembers: [
    { displayName: "Mika", type: "child" },
    { displayName: "Biscuit", type: "pet" },
  ],
};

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

const signInAs = async (name: string) => readCookies(await client.register(`${name}@example.com`));
const createHome = (cookie: string, change: object = {}) =>
  client.post("/api/household", { cookie, body: { ...HOME, ...change } });
const readMe = async (cookie: string): Promise<unknown> =>
  (await client.get("/api/me", cookie)).json();

const countRows = () =>
  database
    .prepare(
      "SELECT (SELECT count(*) FROM household) AS households, (SELECT count(*) FROM member) AS members, (SELECT count(*) FROM category) AS categories",
    )
    .first();

test("a new person has a name and no household", async () => {
  expect(await readMe(await signInAs("new"))).toEqual({
    id: expect.any(String),
    name: NAME,
    household: null,
  });
});

test("setting up a home saves its members and the starting categories in order", async () => {
  const cookie = await signInAs("setup");

  const response = await createHome(cookie);
  const created: unknown = await response.json();

  expect(response.status).toBe(201);
  expect(created).toEqual({
    id: expect.any(String),
    name: "Our home",
    displayCurrency: "EUR",
    timeZone: "Europe/Berlin",
    members: [
      { id: expect.any(String), displayName: "Alex", type: "adult", role: "owner" },
      { id: expect.any(String), displayName: "Mika", type: "child", role: null },
      { id: expect.any(String), displayName: "Biscuit", type: "pet", role: null },
    ],
    categories: STARTING_CATEGORY_KEYS.map((defaultKey) => ({
      id: expect.any(String),
      defaultKey,
      name: null,
      icon: null,
    })),
  });
  expect(await readMe(cookie)).toEqual({
    id: expect.any(String),
    name: NAME,
    household: created,
  });
});

test("a home can have as many members as allowed", async () => {
  const otherMembers = Array.from({ length: MAX_MEMBERS - 1 }, (_, index) => ({
    displayName: `Member ${index}`,
    type: "adult",
  }));

  const response = await createHome(await signInAs("crowd"), { otherMembers });

  expect(await response.json()).toMatchObject({
    members: [{ displayName: "Alex" }, ...otherMembers],
  });
});

test("archived members and categories are left out", async () => {
  const cookie = await signInAs("archive");
  await createHome(cookie);
  await database.batch([
    database.prepare("UPDATE member SET archived_at = 1 WHERE display_name = 'Mika'"),
    database.prepare("UPDATE category SET archived_at = 1 WHERE default_key = 'pets'"),
  ]);

  const me = JSON.stringify(await readMe(cookie));

  expect(me).toContain("Biscuit");
  expect(me).not.toContain("Mika");
  expect(me).not.toContain("pets");
});

test("two people see only their own name and home", async () => {
  const first = readCookies(await client.register("first@example.com", "First Person"));
  const second = readCookies(await client.register("second@example.com", "Second Person"));
  await createHome(first, { name: "First home" });
  await createHome(second, { name: "Second home" });

  expect(await readMe(first)).toMatchObject({
    name: "First Person",
    household: { name: "First home" },
  });
  expect(await readMe(second)).toMatchObject({
    name: "Second Person",
    household: { name: "Second home" },
  });
});

test("a household ID, role or login in the request changes nothing", async () => {
  const victim = await signInAs("victim");
  await createHome(victim);
  const before = await readMe(victim);
  // Safe assertion: the trial route answers with the signed-in person, who has a home here.
  const person = (await client.readPerson(victim)) as {
    userId: string;
    member: { householdId: string };
  };
  const { userId } = person;
  const { householdId } = person.member;

  const response = await createHome(await signInAs("attacker"), {
    id: householdId,
    householdId,
    userId,
    otherMembers: [{ displayName: "Kim", type: "adult", role: "owner", userId, householdId }],
  });

  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({
    id: expect.not.stringMatching(householdId),
    members: [{ role: "owner" }, { displayName: "Kim", role: null }],
  });
  expect(await readMe(victim)).toEqual(before);
});

test("a second home is refused and changes nothing", async () => {
  const cookie = await signInAs("twice");
  await createHome(cookie);
  const rows = await countRows();

  const failure = await readFailure(await createHome(cookie, { name: "Second home" }));

  expect(failure).toMatchObject({ status: 409, code: "household_exists" });
  expect(await countRows()).toEqual(rows);
});

test("two requests at the same moment create one home", async () => {
  const cookie = await signInAs("double");
  const rows = await countRows();

  const responses = await Promise.all([createHome(cookie), createHome(cookie)]);

  expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
  expect(await countRows()).toEqual({
    households: Number(rows?.households) + 1,
    members: Number(rows?.members) + 3,
    categories: Number(rows?.categories) + STARTING_CATEGORY_KEYS.length,
  });
});

test("a failure at the last row leaves nothing behind", async () => {
  const cookie = await signInAs("halfway");
  const rows = await countRows();
  await database.exec(
    "CREATE TRIGGER fail_last BEFORE INSERT ON category WHEN NEW.default_key = 'other' BEGIN SELECT RAISE(ABORT, 'private detail'); END",
  );

  const failure = await readFailure(await createHome(cookie));
  await database.exec("DROP TRIGGER fail_last");

  expect(failure).toMatchObject({ status: 500, code: "internal_error" });
  expect(await countRows()).toEqual(rows);
  expect(JSON.stringify(errorLog.mock.calls)).not.toContain("private detail");
  expect((await createHome(cookie)).status).toBe(201);
});

test.each([
  { field: "name", change: { name: " " } },
  { field: "displayCurrency", change: { displayCurrency: "XXX" } },
  { field: "timeZone", change: { timeZone: "Europe/Nowhere" } },
  {
    field: "otherMembers",
    change: { otherMembers: Array(MAX_MEMBERS).fill(HOME.otherMembers[0]) },
  },
])("a wrong $field is named and nothing is saved", async ({ field, change }) => {
  const cookie = await signInAs(`wrong-${field.toLowerCase()}`);

  const failure = await readFailure(await createHome(cookie, change));

  expect(failure).toEqual({ status: 400, code: "invalid_input", field });
  expect(await readMe(cookie)).toMatchObject({ household: null });
});

test("without a sign-in, every address except health and sign-in is closed", async () => {
  const addresses = apiRoutes.routes.filter(({ path }) => !/^\/(health|auth)(\/|$)/.test(path));

  expect(addresses).not.toBeEmpty();
  for (const { method, path } of addresses) {
    const request = method === "POST" ? client.post(`/api${path}`) : client.get(`/api${path}`);
    expect(await readFailure(await request)).toMatchObject({ status: 401, code: "not_signed_in" });
  }
});

// Cloudflare's runtime has its own list of time zones, so the other tests do not prove this.
test("the built Worker knows time zones and sets up a home", async () => {
  const cookie = await signInAs("built");
  const send = (timeZone: string) =>
    server.fetch("/api/household", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: TEST_SETTINGS.APP_URL,
        Cookie: cookie,
      },
      body: JSON.stringify({ ...HOME, timeZone }),
    });

  const unknown = await readFailure(await send("Europe/Nowhere"));
  const known = await send("Asia/Tehran");

  expect(unknown).toMatchObject({ code: "invalid_input", field: "timeZone" });
  expect(known.status).toBe(201);
});
