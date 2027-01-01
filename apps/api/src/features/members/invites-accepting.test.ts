import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  type Mock,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { createApiServer, migrateDatabase } from "../../testing/api-server";
import { createSignInClient, readFailure } from "../../testing/sign-in-client";
import { createHomeClient } from "../../testing/home-client";
import { INVITE_VALID_MS } from "./invites.service";

const server = createApiServer();
let client: ReturnType<typeof createSignInClient>;
let log: Mock<typeof console.log>;
let errorLog: Mock<typeof console.error>;

beforeAll(async () => {
  await server.listen();
  client = createSignInClient(await migrateDatabase(server));
});
beforeEach(() => {
  log = spyOn(console, "log").mockImplementation(() => {});
  errorLog = spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  setSystemTime();
  log.mockRestore();
  errorLog.mockRestore();
});
afterAll(async () => {
  await server.close();
});

type Homes = ReturnType<typeof createHomeClient>;
type Home = Awaited<ReturnType<Homes["createHome"]>>;
let homes: Homes;
beforeAll(() => {
  homes = createHomeClient(client);
});

const ENDED = { status: 410, code: "invite_ended" as const, field: undefined };

const endings: { ending: string; end: (home: Home, secret: string) => Promise<unknown> }[] = [
  {
    ending: "used by someone else",
    end: async (_, secret) => homes.accept(secret, await homes.signInAs("first")),
  },
  { ending: "replaced", end: (home) => home.invite("Sam") },
  {
    ending: "cancelled",
    end: async (home) => {
      const path = `${home.path}/invites/${(await home.findMember("Sam")).id}`;
      const answer = await client.post(path, { method: "DELETE", cookie: home.owner });
      expect(answer.status).toBe(204);
      expect((await home.findMember("Sam")).invitedUntil).toBeNull();
    },
  },
  {
    ending: "expired",
    end: async () => setSystemTime(new Date(Date.now() + INVITE_VALID_MS)),
  },
];
test.each(endings)("a link that is $ending has ended for everyone", async ({ end }) => {
  const home = await homes.createHome();
  const late = await homes.signInAs("late");
  const { secret } = await home.invite("Sam");
  await end(home, secret);
  const before = await home.readMembers();

  expect(await readFailure(await homes.open(secret))).toEqual(ENDED);
  expect(await readFailure(await homes.open(secret, late))).toEqual(ENDED);
  expect(await readFailure(await homes.accept(secret, late))).toEqual(ENDED);
  expect(await home.readMembers()).toEqual(before);
});

test.each(["", "invented", "a".repeat(43)])("the invented link %p has ended", async (secret) => {
  expect(await readFailure(await homes.open(secret))).toEqual(ENDED);
  expect(await readFailure(await homes.accept(secret, await homes.signInAs("guess")))).toEqual(
    ENDED,
  );
});

test("a link works until the last moment of its seven days, and not at the end of them", async () => {
  const home = await homes.createHome();
  const start = new Date();
  setSystemTime(start);
  const { secret, expiresAt } = await home.invite("Sam");
  expect(new Date(expiresAt).getTime() - start.getTime()).toBe(168 * 60 * 60 * 1000);

  setSystemTime(new Date(start.getTime() + INVITE_VALID_MS));
  expect(await readFailure(await homes.open(secret))).toEqual(ENDED);
  expect((await home.findMember("Sam")).invitedUntil).toBeNull();

  setSystemTime(new Date(start.getTime() + INVITE_VALID_MS - 1));
  expect((await homes.open(secret)).status).toBe(200);
  expect((await homes.accept(secret, await homes.signInAs("sam"))).status).toBe(200);
});

test("opening a link many times does not use it up", async () => {
  const home = await homes.createHome();
  const { secret } = await home.invite("Sam");

  for (let count = 0; count < 3; count += 1) await homes.open(secret);

  expect((await homes.accept(secret, await homes.signInAs("sam"))).status).toBe(200);
});

test("of two people who accept at the same moment, one joins", async () => {
  const home = await homes.createHome();
  const { secret } = await home.invite("Sam");
  const both = [await homes.signInAs("one"), await homes.signInAs("two")];

  const answers = await Promise.all(both.map((cookie) => homes.accept(secret, cookie)));

  expect(answers.map(({ status }) => status).sort()).toEqual([200, 410]);
  expect((await home.readMembers()).filter(({ role }) => role === "editor")).toHaveLength(1);
});

test("a second tap is answered like the first, and the old link leads to the home", async () => {
  const home = await homes.createHome();
  const { secret } = await home.invite("Sam");
  const sam = await homes.signInAs("sam");

  const answers = await Promise.all([homes.accept(secret, sam), homes.accept(secret, sam)]);
  const later = await homes.accept(secret, sam);

  for (const answer of [...answers, later]) {
    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual({ householdId: home.id });
  }
  expect(await (await homes.open(secret, sam)).json()).toEqual({
    status: "joined",
    householdId: home.id,
  });
});

test("someone in the home cannot use a link for another person, and it stays open", async () => {
  const home = await homes.createHome();
  const { secret } = await home.invite("Sam");
  const before = await home.readMembers();

  const opened = await homes.open(secret, home.owner);
  const failure = await readFailure(await homes.accept(secret, home.owner));

  expect(await opened.json()).toEqual({
    status: "already_in_household",
    householdId: home.id,
    householdName: "Our home",
    memberName: "Sam",
  });
  expect(failure).toMatchObject({ status: 409, code: "already_in_household" });
  expect(await home.readMembers()).toEqual(before);
  expect((await homes.accept(secret, await homes.signInAs("sam"))).status).toBe(200);
});

test("someone with an own home joins and keeps it", async () => {
  const own = await homes.createHome();
  const home = await homes.createHome();

  await homes.accept((await home.invite("Sam")).secret, own.owner);

  expect(await (await client.get("/api/me", own.owner)).json()).toMatchObject({
    households: [
      { id: own.id, role: "owner" },
      { id: home.id, role: "editor" },
    ],
  });
});

test("accepting needs a sign-in, and the link stays open", async () => {
  const home = await homes.createHome();
  const { secret } = await home.invite("Sam");

  expect(await readFailure(await homes.accept(secret))).toMatchObject({ code: "not_signed_in" });
  expect((await homes.open(secret)).status).toBe(200);
});
