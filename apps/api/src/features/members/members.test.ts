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
import { MAX_MEMBERS } from "@squirrel/schemas";
import { createApiServer, migrateDatabase } from "../../testing/api-server";
import { createSignInClient, readFailure, readId } from "../../testing/sign-in-client";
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

let homes: ReturnType<typeof createHomeClient>;
beforeAll(() => {
  homes = createHomeClient(client);
});

const KIM = { displayName: "Kim", type: "pet" };

test("the owner adds a person, and sending it again adds nobody twice", async () => {
  const home = await homes.createHome();
  const id = crypto.randomUUID();
  const add = () =>
    client.post(`${home.path}/members`, { cookie: home.owner, body: { id, ...KIM } });

  const answers = [...(await Promise.all([add(), add()])), await add()];

  for (const answer of answers) {
    expect(answer.status).toBe(201);
    expect(await readId(answer)).toBe(id);
  }
  expect(await home.readMembers()).toHaveLength(4);
  expect(await home.findMember("Kim")).toEqual({
    id,
    ...KIM,
    role: null,
    isMe: false,
    invitedUntil: null,
  });
});

test("the ID of a person in another home is refused", async () => {
  const home = await homes.createHome();
  const other = await homes.createHome();
  const body = { id: crypto.randomUUID(), ...KIM };
  await client.post(`${other.path}/members`, { cookie: other.owner, body });

  const answer = await client.post(`${home.path}/members`, { cookie: home.owner, body });

  expect(await readFailure(answer)).toEqual({ status: 400, code: "invalid_input", field: "id" });
  expect(await home.readMembers()).toHaveLength(3);
});

test("a login or role in the request changes nothing", async () => {
  const home = await homes.createHome();
  const other = await homes.createHome();
  // Safe assertion: the trial route answers with the signed-in person.
  const { userId } = (await client.readPerson(other.owner)) as { userId: string };

  await client.post(`${home.path}/members`, {
    cookie: home.owner,
    body: { id: crypto.randomUUID(), ...KIM, userId, role: "owner", householdId: other.id },
  });

  expect(await home.findMember("Kim")).toMatchObject({ role: null });
  expect(await other.readMembers()).toHaveLength(3);
});

test("a full home takes nobody else, neither added nor invited", async () => {
  const home = await homes.createHome();
  const add = (id = crypto.randomUUID()) =>
    client.post(`${home.path}/members`, { cookie: home.owner, body: { id, ...KIM } });
  const lastId = crypto.randomUUID();
  for (let count = 4; count < MAX_MEMBERS; count += 1) await add();
  await add(lastId);

  const full = { status: 409, code: "too_many_members" as const, field: undefined };
  expect(await readFailure(await add())).toEqual(full);
  expect(
    await readFailure(
      await home.sendInvite({ memberId: crypto.randomUUID(), displayName: "One more" }),
    ),
  ).toEqual(full);
  // Nobody new, so these still work.
  expect((await add(lastId)).status).toBe(201);
  expect((await home.sendInvite({ memberId: (await home.findMember("Sam")).id })).status).toBe(201);
});

const removeAccess = (path: string, memberId: string, cookie: string) =>
  client.post(`${path}/members/${memberId}/access`, { method: "DELETE", cookie });

test("without access, the next request is refused, and the person stays in the list", async () => {
  const home = await homes.createSharedHome();
  const member = await home.findMember("Sam");
  expect((await client.get(home.path, home.sam)).status).toBe(200);

  const answers = [
    await removeAccess(home.path, member.id, home.owner),
    await removeAccess(home.path, member.id, home.owner),
  ];

  expect(answers.map(({ status }) => status)).toEqual([204, 204]);
  expect(await readFailure(await client.get(home.path, home.sam))).toMatchObject({
    status: 404,
    code: "household_not_found",
  });
  expect(await (await client.get("/api/me", home.sam)).json()).toMatchObject({ households: [] });
  expect(await home.findMember("Sam")).toEqual({ ...member, role: null });
});

test("after removing access, the old link has ended and a new one works", async () => {
  const home = await homes.createHome();
  const sam = await homes.signInAs("sam");
  const { secret } = await home.invite("Sam");
  await homes.accept(secret, sam);
  await removeAccess(home.path, (await home.findMember("Sam")).id, home.owner);

  expect(await readFailure(await homes.accept(secret, sam))).toMatchObject({
    code: "invite_ended",
  });
  const again = await homes.accept((await home.invite("Sam")).secret, sam);

  expect(again.status).toBe(200);
  expect(await home.findMember("Sam")).toMatchObject({ role: "editor" });
});

test("a link that was made while the person joined does not work after removing access", async () => {
  const home = await homes.createHome();
  const { secret, memberId } = await home.invite("Sam");
  await homes.accept(secret, await homes.signInAs("sam"));
  // The same state as after an invite that was replaced at that moment.
  await database
    .prepare("UPDATE invite SET used_at = NULL WHERE member_id = ?")
    .bind(memberId)
    .run();

  await removeAccess(home.path, memberId, home.owner);

  expect(await readFailure(await homes.open(secret))).toMatchObject({ code: "invite_ended" });
});

test("removing access a second time keeps an invite that was sent since", async () => {
  const home = await homes.createSharedHome();
  const { id } = await home.findMember("Sam");
  await removeAccess(home.path, id, home.owner);
  const { secret } = await home.invite("Sam");

  await removeAccess(home.path, id, home.owner);

  expect((await homes.open(secret)).status).toBe(200);
});

test("the owner cannot remove the own access", async () => {
  const home = await homes.createHome();

  const answer = await removeAccess(home.path, (await home.findMember("Alex")).id, home.owner);

  expect(await readFailure(answer)).toMatchObject({ code: "invalid_input", field: "memberId" });
  expect((await client.get(home.path, home.owner)).status).toBe(200);
});

test("the access to another home cannot be removed", async () => {
  const home = await homes.createHome();
  const other = await homes.createSharedHome();

  const foreign = await removeAccess(home.path, (await other.findMember("Sam")).id, home.owner);
  const unknown = await removeAccess(home.path, crypto.randomUUID(), home.owner);

  const failure = await readFailure(foreign);
  expect(failure).toEqual({ status: 404, code: "member_not_found", field: undefined });
  expect(failure).toEqual(await readFailure(unknown));
  expect((await client.get(other.path, other.sam)).status).toBe(200);
});

test("joining and removing access raise the version, so an open form notices it", async () => {
  const home = await homes.createSharedHome();
  const { id } = await home.findMember("Sam");
  const readVersion = () =>
    database.prepare("SELECT version FROM member WHERE id = ?").bind(id).first<number>("version");

  expect(await readVersion()).toBe(2);
  await removeAccess(home.path, id, home.owner);
  expect(await readVersion()).toBe(3);
});
