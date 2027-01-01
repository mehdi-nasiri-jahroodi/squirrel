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
import { createApiServer, migrateDatabase, TEST_SETTINGS } from "../../testing/api-server";
import { createSignInClient, readFailure } from "../../testing/sign-in-client";
import { createHomeClient } from "../../testing/home-client";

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

type Homes = ReturnType<typeof createHomeClient>;
let homes: Homes;
beforeAll(() => {
  homes = createHomeClient(client);
});

const ENDED = { status: 410, code: "invite_ended" as const, field: undefined };

test("an adult in the list is invited, and joins as that person with edit access", async () => {
  const home = await homes.createHome();
  const before = await home.findMember("Sam");
  const sam = await homes.signInAs("sam");

  const { memberId, secret, expiresAt } = await home.invite("Sam");
  const opened = await homes.open(secret, sam);
  const invited = await home.findMember("Sam");
  const accepted = await homes.accept(secret, sam);

  expect(memberId).toBe(before.id);
  expect(secret).toMatch(/^[\w-]{43}$/);
  expect(await opened.json()).toEqual({
    status: "open",
    householdName: "Our home",
    memberName: "Sam",
    inviterName: "Alex",
    expiresAt,
  });
  expect(invited.invitedUntil).toBe(expiresAt);
  expect(accepted.status).toBe(200);
  expect(await accepted.json()).toEqual({ householdId: home.id });
  expect(await home.readMembers(sam)).toEqual([
    expect.objectContaining({ displayName: "Alex", role: "owner", isMe: false }),
    { ...before, role: "editor", isMe: true, invitedUntil: null },
    expect.objectContaining({ displayName: "Mika", role: null }),
  ]);
  // No extra home for someone who was invited.
  expect(await (await client.get("/api/me", sam)).json()).toMatchObject({
    households: [{ id: home.id, role: "editor" }],
  });
});

test("someone new is added to the list in the same step", async () => {
  const home = await homes.createHome();
  const memberId = crypto.randomUUID();

  const answer = await home.sendInvite({ memberId, displayName: " Kim " });

  expect(answer.status).toBe(201);
  expect(await answer.json()).toMatchObject({ memberId });
  expect(await home.findMember("Kim")).toEqual({
    id: memberId,
    displayName: "Kim",
    type: "adult",
    role: null,
    isMe: false,
    invitedUntil: expect.any(String),
  });
});

test("the same new person sent again is added once, and only the newest link works", async () => {
  const home = await homes.createHome();
  const person = { memberId: crypto.randomUUID(), displayName: "Kim" };
  // Safe assertion: this is what the route answers.
  const invite = async () => (await (await home.sendInvite(person)).json()) as { secret: string };

  const first = await invite();
  const second = await invite();

  expect(await home.readMembers()).toHaveLength(4);
  expect(await readFailure(await homes.open(first.secret))).toEqual(ENDED);
  expect((await homes.open(second.secret)).status).toBe(200);
});

test("the same new person sent twice at the same moment is added once", async () => {
  const home = await homes.createHome();
  const person = { memberId: crypto.randomUUID(), displayName: "Kim" };

  const answers = await Promise.all([home.sendInvite(person), home.sendInvite(person)]);

  expect(answers.map(({ status }) => status)).toEqual([201, 201]);
  expect(await home.readMembers()).toHaveLength(4);
});

test("when the invite cannot be saved, nobody is added", async () => {
  const home = await homes.createHome();
  await database.exec(
    "CREATE TRIGGER fail_invite BEFORE INSERT ON invite BEGIN SELECT RAISE(ABORT, 'private detail'); END",
  );

  const answer = await home.sendInvite({ memberId: crypto.randomUUID(), displayName: "Kim" });
  await database.exec("DROP TRIGGER fail_invite");

  expect(await readFailure(answer)).toMatchObject({ status: 500, code: "internal_error" });
  expect(await home.readMembers()).toHaveLength(3);
});

test.each([
  { who: "a child", name: "Mika", code: "invalid_input" as const, status: 400, field: "memberId" },
  { who: "someone with a login", name: "Alex", code: "member_has_login" as const, status: 409 },
])("$who cannot be invited", async ({ name, code, status, field }) => {
  const home = await homes.createHome();

  const answer = await home.sendInvite({ memberId: (await home.findMember(name)).id });

  expect(await readFailure(answer)).toEqual({ status, code, field });
});

test("an invite cannot be cancelled after the person has joined", async () => {
  const home = await homes.createSharedHome();
  const { id } = await home.findMember("Sam");

  const answer = await client.post(`${home.path}/invites/${id}`, {
    method: "DELETE",
    cookie: home.owner,
  });

  expect(await readFailure(answer)).toMatchObject({ status: 409, code: "member_has_login" });
  expect((await client.get(home.path, home.sam)).status).toBe(200);
});

test("a person of another home is refused like one that does not exist", async () => {
  const home = await homes.createHome();
  const other = await homes.createHome();
  const { id: foreignId } = await other.findMember("Sam");
  await other.invite("Sam");
  const before = await other.readMembers();
  const failures = async (memberId: string) => [
    await readFailure(await home.sendInvite({ memberId })),
    await readFailure(
      await client.post(`${home.path}/invites/${memberId}`, {
        method: "DELETE",
        cookie: home.owner,
      }),
    ),
  ];

  const foreign = await failures(foreignId);

  expect(foreign[0]).toEqual({ status: 404, code: "member_not_found", field: undefined });
  expect(foreign).toEqual(await failures(crypto.randomUUID()));
  expect(await other.readMembers()).toEqual(before);
});

test("the ID of a person in another home cannot be used for someone new", async () => {
  const home = await homes.createHome();
  const other = await homes.createHome();
  const memberId = crypto.randomUUID();
  await other.sendInvite({ memberId, displayName: "Kim" });

  const answer = await home.sendInvite({ memberId, displayName: "Kim" });

  expect(await readFailure(answer)).toEqual({
    status: 400,
    code: "invalid_input",
    field: "memberId",
  });
  expect(await home.readMembers()).toHaveLength(3);
});

test("neither the database nor the log holds the secret, and the log holds no name", async () => {
  const home = await homes.createHome();
  const { secret } = await home.invite("Sam");
  const sam = await homes.signInAs("sam");
  await homes.open(secret);
  await homes.accept(secret, sam);
  await homes.accept(secret, home.owner);

  const { results } = await database.prepare("SELECT * FROM invite").all();
  const logged = JSON.stringify([...log.mock.calls, ...errorLog.mock.calls]);

  expect(results).not.toBeEmpty();
  expect(JSON.stringify(results)).not.toContain(secret);
  expect(logged).toContain("/api/invites/accept");
  for (const text of [secret, "Sam", "Alex", "Our home", "example.com"]) {
    expect(logged).not.toContain(text);
  }
  for (const { token_hash: hash } of results) expect(logged).not.toContain(String(hash));
});

test("opening a link is counted by IP address, together with signing in", async () => {
  const keys: string[] = [];
  const count = (name: string) => ({
    limit: async () => {
      keys.push(name);
      return { success: true };
    },
  });
  const home = await homes.createHome();

  await client.post("/api/invites/open", {
    cookie: home.owner,
    body: { secret: "invented" },
    changes: { SIGN_IN_LIMIT: count("sign-in"), USER_LIMIT: count("user") },
  });

  expect(keys).toEqual(["sign-in"]);
});

// The other tests run in Bun, so they do not prove that Cloudflare's runtime can do this.
test("the built Worker makes a secret and finds the invite by it", async () => {
  const home = await homes.createHome();
  const { id: memberId } = await home.findMember("Sam");
  const send = (path: string, body: object, cookie = "") =>
    server.fetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: TEST_SETTINGS.APP_URL,
        Cookie: cookie,
      },
      body: JSON.stringify(body),
    });

  const created = await send(`${home.path}/invites`, { memberId }, home.owner);
  // Safe assertion: this is what the route answers.
  const { secret } = (await created.json()) as { secret: string };
  const opened = await send("/api/invites/open", { secret });

  expect(created.status).toBe(201);
  expect(secret).toMatch(/^[\w-]{43}$/);
  expect(await opened.json()).toMatchObject({ status: "open", memberName: "Sam" });
});
