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
import { eq } from "drizzle-orm";
import { createDb } from "../../db/client";
import { category, expense } from "../../db/schema";
import { createApiServer, migrateDatabase } from "../../testing/api-server";
import { createExpenseClient } from "../../testing/expense-client";
import { createHomeClient } from "../../testing/home-client";
import { createSignInClient, failOnQuery, readFailure } from "../../testing/sign-in-client";

const server = createApiServer();
let database: D1Database;
let client: ReturnType<typeof createSignInClient>;
let homes: ReturnType<typeof createHomeClient>;
let log: Mock<typeof console.log>;
let errorLog: Mock<typeof console.error>;

beforeAll(async () => {
  await server.listen();
  database = await migrateDatabase(server);
  client = createSignInClient(database);
  homes = createHomeClient(client);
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

// Alex owns it, Sam is editor, Mika a child.
const openHome = async () => createExpenseClient(client, await homes.createSharedHome());

const changeSaved = (id: string, values: Partial<typeof expense.$inferInsert>) =>
  createDb(database).update(expense).set(values).where(eq(expense.id, id));

test("the same expense sent again is saved once and answered as before", async () => {
  const home = await openHome();
  const sent = home.build({ description: "Weekly shop" });
  const first: unknown = await (await home.add(sent)).json();

  const second = await home.add(sent);

  expect(second.status).toBe(201);
  expect(await second.json()).toEqual(first);
  expect(await home.list()).toHaveLength(1);
});

test("the same expense sent three times at the same moment is saved once", async () => {
  const home = await openHome();
  const sent = home.build();

  const answers = await Promise.all([home.add(sent), home.add(sent), home.add(sent)]);

  expect(answers.map(({ status }) => status)).toEqual([201, 201, 201]);
  expect(await home.list()).toEqual([{ ...sent, version: 1 }]);
});

test("a second try still works after its category was archived", async () => {
  const home = await openHome();
  const sent = home.build();
  await home.add(sent);
  await createDb(database)
    .update(category)
    .set({ archivedAt: new Date() })
    .where(eq(category.id, sent.categoryId));

  expect((await home.add(sent)).status).toBe(201);
});

test("a correction after a lost answer is told what is saved, for every field", async () => {
  const home = await openHome();
  const samId = (await home.findMember("Sam")).id;
  const sent = home.build();
  await home.add(sent);
  const corrections: Partial<NewExpense>[] = [
    { date: "2027-01-16" },
    { amountMinor: 1350 },
    { currency: "USD" },
    { categoryId: home.findCategoryId("car") },
    { description: "Weekly shop" },
    { paidBy: samId },
    { forWhom: samId },
  ];

  for (const correction of corrections) {
    const answer = await home.add({ ...sent, ...correction });
    const { code, details } = apiErrorSchema.parse(await answer.json());

    expect({ status: answer.status, code }).toEqual({ status: 409, code: "edit_conflict" });
    expect(expenseSchema.parse(details)).toEqual({ ...sent, version: 1 });
  }
  expect(await home.list()).toEqual([{ ...sent, version: 1 }]);
});

test("two different expenses with one ID at the same moment: one is saved, the other is told", async () => {
  const home = await openHome();
  const sent = home.build();

  const answers = await Promise.all([home.add(sent), home.add({ ...sent, amountMinor: 1350 })]);

  expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
  expect(await home.list()).toHaveLength(1);
});

test("a late second try changes nothing about an expense that was changed since", async () => {
  const home = await openHome();
  const sent = home.build();
  await home.add(sent);
  await changeSaved(sent.id, { amountMinor: 9900, version: 2 });

  const answer = await home.add(sent);

  expect(answer.status).toBe(201);
  expect(await answer.json()).toEqual({ ...sent, amountMinor: 9900, version: 2 });
  expect(await home.list()).toMatchObject([{ amountMinor: 9900, version: 2 }]);
});

test("a late second try does not bring back a deleted expense", async () => {
  const home = await openHome();
  const sent = home.build();
  await home.add(sent);
  await changeSaved(sent.id, { deletedAt: new Date(), version: 2 });

  expect((await home.add(sent)).status).toBe(201);
  expect(await home.list()).toEqual([]);
});

test("the ID of an expense in another home is refused and shows nothing of it", async () => {
  const home = await openHome();
  const other = await openHome();
  const foreign = other.build({ description: "private-note" });
  await other.add(foreign);

  const answer = await home.add(home.build({ id: foreign.id }));
  const text = await answer.clone().text();

  expect(await readFailure(answer)).toEqual({ status: 400, code: "invalid_input", field: "id" });
  expect(text).not.toContain("private-note");
  expect(text).not.toContain("details");
  expect(await home.list()).toEqual([]);
  expect(await other.list()).toEqual([{ ...foreign, version: 1 }]);
});

test("the log holds no amount, note or ID of an expense, also for a conflict and a failure", async () => {
  const home = await openHome();
  const sent = home.build({ amountMinor: 987_654, description: "private-note" });

  await home.add(sent);
  await home.add({ ...sent, description: "private-correction" });
  await home.load();
  const failed = await client.post(`${home.path}/expenses`, {
    cookie: home.owner,
    body: home.build({ amountMinor: 987_654, description: "private-note" }),
    changes: { DB: failOnQuery(database, 'insert into "expense"') },
  });

  expect(failed.status).toBe(500);
  expect(errorLog).toHaveBeenCalledTimes(1);
  const logged = JSON.stringify([...log.mock.calls, ...errorLog.mock.calls]);
  expect(logged).toContain('"status":409');
  expect(logged).toContain("/api/households/:householdId/expenses");
  for (const secret of ["987654", "private", sent.id, "2027-01-"]) {
    expect(logged).not.toContain(secret);
  }
});
