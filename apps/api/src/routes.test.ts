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
import { apiRoutes } from "./routes";
import { createApiServer, migrateDatabase } from "./testing/api-server";
import { createHomeClient } from "./testing/home-client";
import { createSignInClient, readCookies, readFailure, readId } from "./testing/sign-in-client";

// Rules for every address at once. They go through the list of routes, so a new one is included by
// itself.
const server = createApiServer();
let client: ReturnType<typeof createSignInClient>;
let log: Mock<typeof console.log>;

beforeAll(async () => {
  await server.listen();
  client = createSignInClient(await migrateDatabase(server));
});
beforeEach(() => {
  log = spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
});
afterAll(async () => {
  await server.close();
});

const signInAs = async (name: string) => readCookies(await client.register(`${name}@example.com`));

const ADDRESSES = apiRoutes.routes.filter(({ method }) => method !== "ALL");

const send = (method: string, path: string, cookie = "") =>
  method === "GET" ? client.get(path, cookie) : client.post(path, { method, cookie });

test("without a sign-in, every address except health, sign-in and opening an invite is closed", async () => {
  const addresses = ADDRESSES.filter(
    ({ path }) => !/^\/(health|auth)(\/|$)/.test(path) && path !== "/invites/open",
  );

  expect(addresses).not.toBeEmpty();
  for (const { method, path } of addresses) {
    expect(await readFailure(await send(method, `/api${path}`))).toMatchObject({
      status: 401,
      code: "not_signed_in",
    });
  }
});

test("every address of a home is closed to others, as if the home did not exist", async () => {
  const addresses = ADDRESSES.filter(({ path }) => path.startsWith("/households/:householdId"));
  const host = await signInAs("insider");
  const stranger = await signInAs("outsider");
  const householdId = await readId(await client.createHome(host));
  await client.createHome(stranger);
  const before = await (await client.get(`/api/households/${householdId}`, host)).json();

  expect(addresses).not.toBeEmpty();
  for (const { method, path } of addresses) {
    const ask = async (id: string) =>
      readFailure(await send(method, `/api${path.replace(":householdId", id)}`, stranger));
    const foreign = await ask(householdId);

    expect(foreign).toEqual({ status: 404, code: "household_not_found", field: undefined });
    expect(foreign).toEqual(await ask(crypto.randomUUID()));
  }
  expect(await (await client.get(`/api/households/${householdId}`, host)).json()).toEqual(before);
});

test("an editor cannot use any address for the owner, also not directly", async () => {
  const addresses = ADDRESSES.filter(({ path }) =>
    /^\/households\/:householdId\/(members|invites)/.test(path),
  );
  const home = await createHomeClient(client).createSharedHome();
  const before = await home.readMembers();
  const { id: memberId } = await home.findMember("Sam");

  expect(addresses).not.toBeEmpty();
  for (const { method, path } of addresses) {
    const address = path.replace(":householdId", home.id).replace(":memberId", memberId);
    expect(await readFailure(await send(method, `/api${address}`, home.sam))).toMatchObject({
      status: 403,
      code: "owner_only",
    });
  }
  expect(await home.readMembers()).toEqual(before);
});
