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
import { apiErrorSchema, expenseSchema, type NewExpense } from "@squirrel/schemas";
import { createApiServer, migrateDatabase } from "../../testing/api-server";
import { createExpenseClient } from "../../testing/expense-client";
import { createHomeClient } from "../../testing/home-client";
import { createSignInClient, readFailure } from "../../testing/sign-in-client";

const server = createApiServer();
let database: D1Database;
let client: ReturnType<typeof createSignInClient>;
let homes: ReturnType<typeof createHomeClient>;
let log: Mock<typeof console.log>;

beforeAll(async () => {
  await server.listen();
  database = await migrateDatabase(server);
  client = createSignInClient(database);
  homes = createHomeClient(client);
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

// Alex owns it, Sam is editor, Mika a child.
const openHome = async () => createExpenseClient(client, await homes.createSharedHome());

type Home = Awaited<ReturnType<typeof openHome>>;

// An expense of Alex, as it is after adding.
async function addOne(home: Home, values: Partial<NewExpense> = {}) {
  const sent = home.build(values);
  await home.add(sent);
  return sent;
}

async function readConflict(answer: Response) {
  const { code, details } = apiErrorSchema.parse(await answer.json());
  return { status: answer.status, code, current: expenseSchema.parse(details) };
}

const DELETED = { status: 410, code: "expense_deleted", field: undefined } as const;

test("deleting hides an expense for everyone, and restoring brings it back unchanged", async () => {
  const home = await openHome();
  const sent = await addOne(home, { description: "Weekly shop" });

  const deleted = await home.remove(sent.id, 1);

  expect(deleted.status).toBe(200);
  expect(await deleted.json()).toEqual({ version: 2 });
  expect(await home.list(undefined, undefined, home.sam)).toEqual([]);

  const restored = await home.restore(sent.id, 2);

  expect(restored.status).toBe(200);
  expect(await restored.json()).toEqual({ ...sent, version: 3 });
  expect(await home.list(undefined, undefined, home.sam)).toEqual([{ ...sent, version: 3 }]);
});

test("an expense someone changed in the meantime is not deleted", async () => {
  const home = await openHome();
  const sent = await addOne(home);
  const { id, ...content } = sent;
  await home.change(id, { ...content, amountMinor: 1350, version: 1 }, home.sam);

  const answer = await home.remove(id, 1);

  const current = { ...sent, amountMinor: 1350, version: 2 };
  expect(await readConflict(answer)).toEqual({ status: 409, code: "edit_conflict", current });
  expect(await home.list()).toEqual([current]);
});

test("of two people who delete the same expense, the second is told that it is gone", async () => {
  const home = await openHome();
  const { id } = await addOne(home);

  const answers = await Promise.all([home.remove(id, 1), home.remove(id, 1, home.sam)]);

  expect(answers.map(({ status }) => status).sort()).toEqual([200, 410]);
  for (const version of [1, 2]) {
    expect(await readFailure(await home.remove(id, version))).toEqual(DELETED);
  }
  expect((await home.restore(id, 2)).status).toBe(200);
});

test("of a change and a deletion at the same moment, only one happens", async () => {
  const home = await openHome();
  const sent = await addOne(home);
  const { id, ...content } = sent;

  const [changed, deleted] = await Promise.all([
    home.change(id, { ...content, amountMinor: 1350, version: 1 }),
    home.remove(id, 1, home.sam),
  ]);

  const outcome = [changed.status, deleted.status];
  expect([
    [200, 409],
    [410, 200],
  ]).toContainEqual(outcome);
  expect(await home.list()).toEqual(
    changed.status === 200 ? [{ ...sent, amountMinor: 1350, version: 2 }] : [],
  );
});

test("undo does nothing if the expense was restored and changed since", async () => {
  const home = await openHome();
  const sent = await addOne(home);
  const { id, ...content } = sent;
  await home.remove(id, 1);
  await home.restore(id, 2, home.sam);
  await home.change(id, { ...content, amountMinor: 1350, version: 3 }, home.sam);

  const answer = await home.restore(id, 2);

  const current = { ...sent, amountMinor: 1350, version: 4 };
  expect(await readConflict(answer)).toEqual({ status: 409, code: "edit_conflict", current });
  expect(await home.list()).toEqual([current]);
});

test("undo does nothing if the expense was restored and deleted again since", async () => {
  const home = await openHome();
  const { id } = await addOne(home);
  await home.remove(id, 1);
  await home.restore(id, 2, home.sam);
  await home.remove(id, 3, home.sam);

  expect(await readFailure(await home.restore(id, 2))).toEqual(DELETED);
  expect(await home.list()).toEqual([]);
});

test("an expense that is not deleted cannot be restored", async () => {
  const home = await openHome();
  const sent = await addOne(home);

  expect((await home.restore(sent.id, 1)).status).toBe(409);
  expect(await home.list()).toEqual([{ ...sent, version: 1 }]);
});

test("a late second try of adding does not bring back an expense that was undone", async () => {
  const home = await openHome();
  const sent = await addOne(home);
  await home.remove(sent.id, 1);

  for (const again of [sent, { ...sent, amountMinor: 1350 }]) {
    expect((await home.add(again)).status).toBe(201);
  }
  expect(await home.list()).toEqual([]);
});

test("an expense of another home is answered like one that does not exist", async () => {
  const home = await openHome();
  const other = await openHome();
  const sent = await addOne(other);
  const gone = await addOne(other);
  await other.remove(gone.id, 1);

  for (const act of [home.remove, home.restore]) {
    const unknown = await readFailure(await act(crypto.randomUUID(), 1));
    expect(unknown).toEqual({ status: 404, code: "expense_not_found", field: undefined });
    for (const [id, version] of [
      [sent.id, 1],
      [gone.id, 2],
    ] as const) {
      expect(await readFailure(await act(id, version))).toEqual(unknown);
    }
  }
  expect(await other.list()).toEqual([{ ...sent, version: 1 }]);
  expect((await other.restore(gone.id, 2)).status).toBe(200);
});

test("without a version, nothing is deleted or restored", async () => {
  const home = await openHome();
  const sent = await addOne(home);
  const path = `${home.path}/expenses/${sent.id}`;
  const refused = { status: 400, code: "invalid_input", field: "version" } as const;

  for (const version of ["", "abc", "0", "1.5", "-1"]) {
    expect(await readFailure(await home.remove(sent.id, version))).toEqual(refused);
  }
  for (const [address, method] of [
    [path, "DELETE"],
    [`${path}/restore`, "POST"],
  ] as const) {
    const answer = await client.post(address, { method, cookie: home.owner });
    expect(await readFailure(answer)).toEqual(refused);
  }
  expect(await home.list()).toEqual([{ ...sent, version: 1 }]);
});
