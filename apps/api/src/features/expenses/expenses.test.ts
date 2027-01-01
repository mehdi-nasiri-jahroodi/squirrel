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
import { category, expense, household, member } from "../../db/schema";
import { createDb } from "../../db/client";
import { eq } from "drizzle-orm";
import { createApiServer, migrateDatabase, TEST_SETTINGS } from "../../testing/api-server";
import { createExpenseClient } from "../../testing/expense-client";
import { createHomeClient } from "../../testing/home-client";
import { createSignInClient, readFailure } from "../../testing/sign-in-client";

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

test("everyone with a login in the home adds expenses and sees the same list", async () => {
  const home = await openHome();
  const samId = (await home.findMember("Sam")).id;
  const mikaId = (await home.findMember("Mika")).id;
  const first = home.build({ description: "Weekly shop", forWhom: mikaId });
  const second = home.build({ paidBy: samId });

  const answer = await home.add(first);
  await home.add(second, home.sam);

  expect(answer.status).toBe(201);
  expect(await answer.json()).toEqual({ ...first, version: 1 });
  const expected = [
    { ...second, version: 1 },
    { ...first, version: 1 },
  ];
  expect(await home.list()).toEqual(expect.arrayContaining(expected));
  expect(await home.list(undefined, undefined, home.sam)).toEqual(await home.list());
});

test("the person who entered an expense is the one signed in, whatever the request says", async () => {
  const home = await openHome();
  const sent = home.build();

  await home.add({ ...sent, createdBy: home.alexId, version: 7, householdId: "other" }, home.sam);

  const [saved] = await createDb(database).select().from(expense).where(eq(expense.id, sent.id));
  expect(saved).toMatchObject({
    householdId: home.id,
    createdBy: (await home.findMember("Sam")).id,
    version: 1,
  });
});

test("a period holds its first and last day, the newest day first, and the last entry of a day first", async () => {
  const home = await openHome();
  const dates = ["2027-01-24", "2027-01-25", "2027-02-24", "2027-01-31", "2027-02-25"];
  for (const date of dates) await home.add(home.build({ date }));
  const late = home.build({ date: "2027-01-31" });
  await home.add(late);
  await createDb(database)
    .update(expense)
    .set({ createdAt: new Date("2100-01-01") })
    .where(eq(expense.id, late.id));

  const found = await home.list("2027-01-25", "2027-02-24");

  expect(found.map(({ date }) => date)).toEqual([
    "2027-02-24",
    "2027-01-31",
    "2027-01-31",
    "2027-01-25",
  ]);
  expect(found[1]?.id).toBe(late.id);
});

test("a refund is saved as a negative amount", async () => {
  const home = await openHome();

  await home.add(home.build({ amountMinor: -6000 }));

  expect(await home.list()).toMatchObject([{ amountMinor: -6000 }]);
});

test("a deleted expense is not in the list", async () => {
  const home = await openHome();
  const sent = home.build();
  await home.add(sent);

  await createDb(database)
    .update(expense)
    .set({ deletedAt: new Date() })
    .where(eq(expense.id, sent.id));

  expect(await home.list()).toEqual([]);
});

test("the list of one home never holds an expense of another", async () => {
  const home = await openHome();
  const other = await openHome();
  await other.add(other.build());

  expect(await home.list()).toEqual([]);
  expect(await other.list()).toHaveLength(1);
});

test.each([
  { name: "without an end", query: "?start=2027-01-01", field: "end" },
  {
    name: "with a day that does not exist",
    query: "?start=2027-02-30&end=2027-03-01",
    field: "start",
  },
  { name: "of more than a year", query: "?start=2027-01-01&end=2028-01-02", field: "end" },
])("a period $name is refused", async ({ query, field }) => {
  const home = await openHome();

  const answer = await client.get(`${home.path}/expenses${query}`, home.owner);

  expect(await readFailure(answer)).toEqual({ status: 400, code: "invalid_input", field });
});

test("a category or person of another home is refused like one that does not exist", async () => {
  const home = await openHome();
  const other = await openHome();
  const attempts = [
    { field: "categoryId", foreign: other.findCategoryId("groceries"), code: "category_not_found" },
    { field: "paidBy", foreign: other.alexId, code: "member_not_found" },
    { field: "forWhom", foreign: other.alexId, code: "member_not_found" },
  ] as const;

  for (const { field, foreign, code } of attempts) {
    const ask = async (id: string) => readFailure(await home.add(home.build({ [field]: id })));

    const failure = await ask(foreign);
    expect(failure).toEqual({ status: 404, code, field: undefined });
    expect(failure).toEqual(await ask(crypto.randomUUID()));
  }
  expect(await home.list()).toEqual([]);
});

test("only an adult can pay, but an expense can be for anyone", async () => {
  const home = await openHome();
  await client.post(`${home.path}/members`, {
    cookie: home.owner,
    body: { id: crypto.randomUUID(), displayName: "Biscuit", type: "pet" },
  });

  for (const name of ["Mika", "Biscuit"]) {
    const { id } = await home.findMember(name);
    expect(await readFailure(await home.add(home.build({ paidBy: id })))).toEqual({
      status: 400,
      code: "invalid_input",
      field: "paidBy",
    });
    expect((await home.add(home.build({ forWhom: id }))).status).toBe(201);
  }
});

test("an archived category or person is refused for a new expense", async () => {
  const home = await openHome();
  const db = createDb(database);
  const archivedAt = new Date();
  const categoryId = home.findCategoryId("pets");
  const samId = (await home.findMember("Sam")).id;
  await db.update(category).set({ archivedAt }).where(eq(category.id, categoryId));
  await db.update(member).set({ archivedAt }).where(eq(member.id, samId));

  for (const change of [{ categoryId }, { paidBy: samId }, { forWhom: samId }]) {
    expect(await readFailure(await home.add(home.build(change)))).toEqual({
      status: 400,
      code: "invalid_input",
      field: Object.keys(change)[0],
    });
  }
  expect(await home.list()).toEqual([]);
});

test.each([
  { field: "currency", change: { currency: "USD" as const } },
  { field: "amountMinor", change: { amountMinor: 0 } },
  { field: "date", change: { date: "2027-02-29" } },
])("a wrong $field is named and nothing is saved", async ({ field, change }) => {
  const home = await openHome();

  const answer = await home.add(home.build(change));

  expect(await readFailure(answer)).toEqual({ status: 400, code: "invalid_input", field });
  expect(await home.list()).toEqual([]);
});

test("a category or person with expenses cannot be deleted, but the whole home can", async () => {
  const home = await openHome();
  const other = await openHome();
  const mikaId = (await home.findMember("Mika")).id;
  const sent = home.build({ forWhom: mikaId });
  await home.add(sent);
  await other.add(other.build());
  const db = createDb(database);
  const countExpenses = () => db.$count(expense, eq(expense.householdId, home.id));

  await expect(db.delete(category).where(eq(category.id, sent.categoryId)).run()).rejects.toThrow();
  await expect(db.delete(member).where(eq(member.id, mikaId)).run()).rejects.toThrow();
  expect(await countExpenses()).toBe(1);

  await db.delete(household).where(eq(household.id, home.id));

  expect(await countExpenses()).toBe(0);
  expect(await other.list()).toHaveLength(1);
});

test("the database itself refuses a category or person of another home", async () => {
  const home = await openHome();
  const other = await openHome();
  const db = createDb(database);
  const insert = (change: object) =>
    db
      .insert(expense)
      .values({ ...home.build(), householdId: home.id, ...change })
      .run();

  await insert({ createdBy: home.alexId });
  for (const change of [
    { categoryId: other.findCategoryId("groceries") },
    { paidBy: other.alexId },
    { forWhom: other.alexId },
    { createdBy: other.alexId },
  ]) {
    await expect(insert(change)).rejects.toThrow();
  }
  expect(await home.list()).toHaveLength(1);
});

test("the built Worker adds and lists an expense", async () => {
  const home = await openHome();
  const sent = home.build({ date: "2028-02-29" });
  const headers = {
    "Content-Type": "application/json",
    Origin: TEST_SETTINGS.APP_URL,
    Cookie: home.owner,
  };

  const added = await server.fetch(`${home.path}/expenses`, {
    method: "POST",
    headers,
    body: JSON.stringify(sent),
  });
  const listed = await server.fetch(`${home.path}/expenses?start=2028-02-01&end=2028-02-29`, {
    headers,
  });

  expect(added.status).toBe(201);
  expect(await listed.json()).toEqual({ expenses: [{ ...sent, version: 1 }] });
});
