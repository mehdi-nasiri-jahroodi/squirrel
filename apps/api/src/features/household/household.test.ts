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
import { MAX_MEMBERS, MAX_OWNED_HOUSEHOLDS, STARTING_CATEGORY_KEYS } from "@squirrel/schemas";
import { createApiServer, migrateDatabase, TEST_SETTINGS } from "../../testing/api-server";
import {
  createSignInClient,
  NAME,
  NEW_HOME,
  readCookies,
  readFailure,
  readId,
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

const signInAs = async (name: string) => readCookies(await client.register(`${name}@example.com`));
const createHome = (cookie: string, change?: object) => client.createHome(cookie, change);
const openHome = (cookie: string, householdId: string) =>
  client.get(`/api/households/${householdId}`, cookie);
const readMe = async (cookie: string): Promise<unknown> =>
  (await client.get("/api/me", cookie)).json();

const countRows = () =>
  database
    .prepare(
      "SELECT (SELECT count(*) FROM household) AS households, (SELECT count(*) FROM member) AS members, (SELECT count(*) FROM category) AS categories",
    )
    .first();

test("a new person has a name and no home", async () => {
  expect(await readMe(await signInAs("new"))).toEqual({
    id: expect.any(String),
    name: NAME,
    households: [],
  });
});

test("setting up a home saves its members and the starting categories in order", async () => {
  const cookie = await signInAs("setup");

  const id = crypto.randomUUID();
  const response = await createHome(cookie, { id });
  const created: unknown = await response.json();

  expect(response.status).toBe(201);
  expect(created).toEqual({
    id,
    name: "Our home",
    displayCurrency: "EUR",
    timeZone: "Europe/Berlin",
    monthStartDay: 1,
    members: [
      {
        id: expect.any(String),
        displayName: "Alex",
        type: "adult",
        role: "owner",
        isMe: true,
        invitedUntil: null,
      },
      {
        id: expect.any(String),
        displayName: "Mika",
        type: "child",
        role: null,
        isMe: false,
        invitedUntil: null,
      },
      {
        id: expect.any(String),
        displayName: "Biscuit",
        type: "pet",
        role: null,
        isMe: false,
        invitedUntil: null,
      },
    ],
    categories: STARTING_CATEGORY_KEYS.map((defaultKey) => ({
      id: expect.any(String),
      defaultKey,
      name: null,
      icon: null,
      recentUses: 0,
    })),
  });
  expect(await readMe(cookie)).toEqual({
    id: expect.any(String),
    name: NAME,
    households: [{ id, name: "Our home", role: "owner", memberCount: 3 }],
  });
  expect(await (await openHome(cookie, id)).json()).toEqual(created);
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
  const id = await readId(await createHome(cookie));
  await database.batch([
    database.prepare("UPDATE member SET archived_at = 1 WHERE display_name = 'Mika'"),
    database.prepare("UPDATE category SET archived_at = 1 WHERE default_key = 'pets'"),
  ]);

  const home = await (await openHome(cookie, id)).text();

  expect(home).toContain("Biscuit");
  expect(home).not.toContain("Mika");
  expect(home).not.toContain("pets");
  expect(await readMe(cookie)).toMatchObject({ households: [{ memberCount: 2 }] });
});

test("two people see only their own name and home", async () => {
  const first = readCookies(await client.register("first@example.com", "First Person"));
  const second = readCookies(await client.register("second@example.com", "Second Person"));
  await createHome(first, { name: "First home" });
  await createHome(second, { name: "Second home" });

  expect(await readMe(first)).toMatchObject({
    name: "First Person",
    households: [{ name: "First home" }],
  });
  expect(await readMe(second)).toMatchObject({
    name: "Second Person",
    households: [{ name: "Second home" }],
  });
});

test("a household ID, role or login in the request body changes nothing", async () => {
  const victim = await signInAs("victim");
  const householdId = await readId(await createHome(victim));
  const before = await readMe(victim);
  // Safe assertion: the trial route answers with the signed-in person.
  const { userId } = (await client.readPerson(victim)) as { userId: string };

  const response = await createHome(await signInAs("attacker"), {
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

test("the ID of someone else's home is refused and shows nothing of it", async () => {
  const victim = await signInAs("owner");
  const id = await readId(await createHome(victim, { name: "Private home" }));
  const attacker = await signInAs("thief");
  const rows = await countRows();

  const failure = await readFailure(await createHome(attacker, { id }));

  expect(failure).toEqual({ status: 400, code: "invalid_input", field: "id" });
  expect(await countRows()).toEqual(rows);
  expect(await readMe(attacker)).toMatchObject({ households: [] });
});

test("one person can own a home and be editor in another, and sees the right one", async () => {
  const sam = await signInAs("sam");
  const ownId = await readId(await createHome(sam, { name: "Sam's home", displayName: "Sam" }));
  const sharedId = await readId(await createHome(await signInAs("host"), { name: "Shared home" }));
  // Safe assertion: the trial route answers with the signed-in person.
  const { userId } = (await client.readPerson(sam)) as { userId: string };
  await database
    .prepare(
      "UPDATE member SET user_id = ?, role = 'editor', type = 'adult' WHERE household_id = ? AND display_name = 'Mika'",
    )
    .bind(userId, sharedId)
    .run();
  // So that no category of the two homes is the same.
  await database
    .prepare("UPDATE category SET name = 'Shared' WHERE household_id = ?")
    .bind(sharedId)
    .run();

  expect(await readMe(sam)).toMatchObject({
    households: [
      { id: ownId, name: "Sam's home", role: "owner" },
      { id: sharedId, name: "Shared home", role: "editor" },
    ],
  });
  expect(await (await openHome(sam, ownId)).json()).toMatchObject({
    members: [{ displayName: "Sam", isMe: true }, { isMe: false }, { isMe: false }],
    categories: STARTING_CATEGORY_KEYS.map(() => ({ name: null })),
  });
  expect(await (await openHome(sam, sharedId)).json()).toMatchObject({
    members: [{ displayName: "Alex", isMe: false }, { displayName: "Mika", isMe: true }, {}],
    categories: STARTING_CATEGORY_KEYS.map(() => ({ name: "Shared" })),
  });
});

test("the same home sent again is saved once and answered as before", async () => {
  const cookie = await signInAs("twice");
  const id = crypto.randomUUID();
  const first: unknown = await (await createHome(cookie, { id })).json();
  const rows = await countRows();

  const second = await createHome(cookie, { id, name: "Another name" });

  expect(second.status).toBe(201);
  expect(await second.json()).toEqual(first);
  expect(await countRows()).toEqual(rows);
});

test("the same home sent twice at the same moment is saved once", async () => {
  const cookie = await signInAs("double");
  const id = crypto.randomUUID();
  const rows = await countRows();

  const responses = await Promise.all([createHome(cookie, { id }), createHome(cookie, { id })]);

  expect(responses.map(({ status }) => status)).toEqual([201, 201]);
  expect(await countRows()).toEqual({
    households: Number(rows?.households) + 1,
    members: Number(rows?.members) + 3,
    categories: Number(rows?.categories) + STARTING_CATEGORY_KEYS.length,
  });
});

test("nobody can own more homes than allowed, but the last one can be sent again", async () => {
  const cookie = await signInAs("collector");
  const ids = Array.from({ length: MAX_OWNED_HOUSEHOLDS }, () => crypto.randomUUID());
  for (const id of ids) expect((await createHome(cookie, { id })).status).toBe(201);

  const failure = await readFailure(await createHome(cookie));
  const again = await createHome(cookie, { id: ids.at(-1) });

  expect(failure).toMatchObject({ status: 409, code: "too_many_households" });
  expect(again.status).toBe(201);
  expect(await readMe(cookie)).toMatchObject({ households: ids.map((id) => ({ id })) });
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
  { field: "id", change: { id: "not-random" } },
  { field: "name", change: { name: " " } },
  { field: "displayCurrency", change: { displayCurrency: "XXX" } },
  { field: "timeZone", change: { timeZone: "Europe/Nowhere" } },
  {
    field: "otherMembers",
    change: { otherMembers: Array(MAX_MEMBERS).fill(NEW_HOME.otherMembers[0]) },
  },
])("a wrong $field is named and nothing is saved", async ({ field, change }) => {
  const cookie = await signInAs(`wrong-${field.toLowerCase()}`);

  const failure = await readFailure(await createHome(cookie, change));

  expect(failure).toEqual({ status: 400, code: "invalid_input", field });
  expect(await readMe(cookie)).toMatchObject({ households: [] });
});

// Cloudflare's runtime has its own list of time zones, so the other tests do not prove this.
test("the built Worker knows time zones and sets up a home", async () => {
  const cookie = await signInAs("built");
  const sendToWorker = (timeZone: string) =>
    server.fetch("/api/households", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: TEST_SETTINGS.APP_URL,
        Cookie: cookie,
      },
      body: JSON.stringify({ id: crypto.randomUUID(), ...NEW_HOME, timeZone }),
    });

  const unknown = await readFailure(await sendToWorker("Europe/Nowhere"));
  const known = await sendToWorker("Asia/Tehran");

  expect(unknown).toMatchObject({ code: "invalid_input", field: "timeZone" });
  expect(known.status).toBe(201);
});
