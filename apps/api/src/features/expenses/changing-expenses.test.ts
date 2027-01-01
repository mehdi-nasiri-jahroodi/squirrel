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
import { category, expense, member } from "../../db/schema";
import { createApiServer, migrateDatabase, TEST_SETTINGS } from "../../testing/api-server";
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

type Home = Awaited<ReturnType<typeof openHome>>;

// An expense of Alex, as it is after adding.
async function addOne(home: Home, values: Partial<NewExpense> = {}) {
  const sent = home.build(values);
  await home.add(sent);
  const { id, ...content } = sent;
  return { id, sent, content };
}

const archive = (table: typeof category | typeof member, id: string) =>
  createDb(database).update(table).set({ archivedAt: new Date() }).where(eq(table.id, id));

const refused = (field?: string) => ({ status: 400, code: "invalid_input" as const, field });

async function readConflict(answer: Response) {
  const { code, details } = apiErrorSchema.parse(await answer.json());
  return { status: answer.status, code, current: expenseSchema.parse(details) };
}

test("a change saves the whole form and raises the version", async () => {
  const home = await openHome();
  const samId = (await home.findMember("Sam")).id;
  const mikaId = (await home.findMember("Mika")).id;
  const { id } = await addOne(home);
  const changed = {
    date: "2027-01-20",
    amountMinor: -6000,
    currency: "EUR" as const,
    categoryId: home.findCategoryId("car"),
    description: "Returned shoes",
    paidBy: samId,
    forWhom: mikaId,
  };

  const answer = await home.change(id, { ...changed, version: 1 }, home.sam);

  expect(answer.status).toBe(200);
  expect(await answer.json()).toEqual({ id, ...changed, version: 2 });
  expect(await home.list()).toEqual([{ id, ...changed, version: 2 }]);
});

test("a change keeps who entered the expense, its home and its ID, whatever the request says", async () => {
  const home = await openHome();
  const other = await openHome();
  const { id, content } = await addOne(home);
  const extra = { id: crypto.randomUUID(), householdId: other.id, createdBy: other.alexId };

  await home.change(id, { ...content, ...extra, amountMinor: 1350, version: 1 }, home.sam);

  const [saved] = await createDb(database).select().from(expense).where(eq(expense.id, id));
  expect(saved).toMatchObject({ householdId: home.id, createdBy: home.alexId, amountMinor: 1350 });
});

test("of two people who change the same expense, the second is told what is saved now", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);
  await home.change(id, { ...content, amountMinor: 1350, version: 1 });

  const late = await home.change(id, { ...content, description: "Bakery", version: 1 }, home.sam);

  const current = { id, ...content, amountMinor: 1350, version: 2 };
  expect(await readConflict(late)).toEqual({ status: 409, code: "edit_conflict", current });
  expect(await home.list()).toEqual([current]);
});

test("after a conflict, the new version saves, and a third change is noticed too", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);
  const mine = { ...content, description: "Bakery" };
  await home.change(id, { ...content, amountMinor: 1350, version: 1 });
  await home.change(id, { ...content, amountMinor: 1450, version: 2 });

  expect((await home.change(id, { ...mine, version: 2 }, home.sam)).status).toBe(409);
  expect((await home.change(id, { ...mine, version: 3 }, home.sam)).status).toBe(200);
  expect(await home.list()).toEqual([{ id, ...mine, version: 4 }]);
});

test("of different changes at the same moment, exactly one is saved", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);

  const answers = await Promise.all(
    [1, 2, 3, 4, 5].map((amountMinor) => home.change(id, { ...content, amountMinor, version: 1 })),
  );

  expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409, 409]);
  const winner: unknown = await answers.find(({ status }) => status === 200)?.json();
  expect(await home.list()).toEqual([expenseSchema.parse(winner)]);
  expect(winner).toMatchObject({ version: 2 });
});

test("the same change again, or from two people at once, is answered as if just saved", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);
  const correction = { ...content, amountMinor: 1350, version: 1 };
  const saved = { id, ...content, amountMinor: 1350, version: 2 };

  const answers = await Promise.all([
    home.change(id, correction),
    home.change(id, correction, home.sam),
  ]);
  const again = await home.change(id, correction);

  for (const answer of [...answers, again]) {
    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual(saved);
  }
  expect(await home.list()).toEqual([saved]);
});

test("a second try still works after its new category was archived", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);
  const correction = { ...content, categoryId: home.findCategoryId("pets"), version: 1 };
  await home.change(id, correction);
  await archive(category, correction.categoryId);

  expect((await home.change(id, correction)).status).toBe(200);
});

test("who keeps an archived category that someone else replaced is told about the change", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);
  await archive(category, content.categoryId);
  const replaced = { ...content, categoryId: home.findCategoryId("car") };
  await home.change(id, { ...replaced, version: 1 }, home.sam);

  const late = await home.change(id, { ...content, description: "Bakery", version: 1 });

  const current = { id, ...replaced, version: 2 };
  expect(await readConflict(late)).toEqual({ status: 409, code: "edit_conflict", current });
});

test("a deleted expense cannot be changed, also with its newest version", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);
  await home.remove(id, 1);

  for (const version of [1, 2]) {
    expect(await readFailure(await home.change(id, { ...content, version }))).toEqual({
      status: 410,
      code: "expense_deleted",
      field: undefined,
    });
  }
  expect(await home.list()).toEqual([]);
});

test("a category or person of another home is refused like one that does not exist", async () => {
  const home = await openHome();
  const other = await openHome();
  const { id, sent, content } = await addOne(home);
  const attempts = [
    { field: "categoryId", foreign: other.findCategoryId("groceries"), code: "category_not_found" },
    { field: "paidBy", foreign: other.alexId, code: "member_not_found" },
    { field: "forWhom", foreign: other.alexId, code: "member_not_found" },
  ] as const;

  for (const { field, foreign, code } of attempts) {
    const ask = async (value: string) =>
      readFailure(await home.change(id, { ...content, [field]: value, version: 1 }));

    const failure = await ask(foreign);
    expect(failure).toEqual({ status: 404, code, field: undefined });
    expect(failure).toEqual(await ask(crypto.randomUUID()));
  }
  expect(await home.list()).toEqual([{ ...sent, version: 1 }]);
});

test("an expense of another home is answered like one that does not exist", async () => {
  const home = await openHome();
  const other = await openHome();
  const { id, sent } = await addOne(other, { description: "private-note" });
  const { id: _id, ...content } = home.build();

  for (const version of [1, 2]) {
    const ask = async (expenseId: string) =>
      readFailure(await home.change(expenseId, { ...content, version }));

    const failure = await ask(id);
    expect(failure).toEqual({ status: 404, code: "expense_not_found", field: undefined });
    expect(failure).toEqual(await ask(crypto.randomUUID()));
  }
  expect(await other.list()).toEqual([{ ...sent, version: 1 }]);
});

test("a child or pet cannot become the payer", async () => {
  const home = await openHome();
  const { id, sent, content } = await addOne(home);
  await client.post(`${home.path}/members`, {
    cookie: home.owner,
    body: { id: crypto.randomUUID(), displayName: "Biscuit", type: "pet" },
  });

  for (const name of ["Mika", "Biscuit"]) {
    const paidBy = (await home.findMember(name)).id;
    const answer = await home.change(id, { ...content, paidBy, version: 1 });

    expect(await readFailure(answer)).toEqual(refused("paidBy"));
  }
  expect(await home.list()).toEqual([{ ...sent, version: 1 }]);
});

test("an edited expense keeps its archived category and people, but cannot get other ones", async () => {
  const home = await openHome();
  const samId = (await home.findMember("Sam")).id;
  const groceries = home.findCategoryId("groceries");
  const pets = home.findCategoryId("pets");
  const old = await addOne(home, { paidBy: samId, forWhom: samId });
  const { id, content } = await addOne(home);
  await archive(category, groceries);
  await archive(category, pets);
  await archive(member, samId);

  const kept = await home.change(old.id, { ...old.content, amountMinor: 1350, version: 1 });

  expect(kept.status).toBe(200);
  expect(await kept.json()).toMatchObject({ categoryId: groceries, paidBy: samId, forWhom: samId });
  for (const change of [{ categoryId: pets }, { paidBy: samId }, { forWhom: samId }]) {
    const answer = await home.change(id, { ...content, ...change, version: 1 });
    expect(await readFailure(answer)).toEqual(refused(Object.keys(change)[0]));
  }
});

test.each([
  { field: "currency", change: { currency: "USD" as const } },
  { field: "amountMinor", change: { amountMinor: 0 } },
  { field: "date", change: { date: "2027-02-29" } },
  { field: "version", change: { version: 0 } },
])("a wrong $field is named and nothing is saved", async ({ field, change }) => {
  const home = await openHome();
  const { id, sent, content } = await addOne(home);

  const answer = await home.change(id, { ...content, version: 1, ...change });

  expect(await readFailure(answer)).toEqual(refused(field));
  expect(await home.list()).toEqual([{ ...sent, version: 1 }]);
});

test("the log holds no amount, note or ID of an expense, also for a conflict and a failure", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home, { amountMinor: 987_654, description: "private-note" });

  await home.change(id, { ...content, description: "private-change", version: 1 });
  await home.change(id, { ...content, description: "private-late", version: 1 });
  await home.remove(id, 1);
  const failed = await client.post(`${home.path}/expenses/${id}`, {
    method: "PUT",
    cookie: home.owner,
    body: { ...content, version: 2 },
    changes: { DB: failOnQuery(database, 'update "expense"') },
  });

  expect(failed.status).toBe(500);
  expect(errorLog).toHaveBeenCalledTimes(1);
  const logged = JSON.stringify([...log.mock.calls, ...errorLog.mock.calls]);
  expect(logged.match(/"status":409/g)).toHaveLength(2);
  expect(logged).toContain("/api/households/:householdId/expenses/:expenseId");
  for (const secret of ["987654", "private", id, "2027-01-", "version"]) {
    expect(logged).not.toContain(secret);
  }
});

test("the built Worker changes, deletes and restores an expense", async () => {
  const home = await openHome();
  const { id, content } = await addOne(home);
  const send = (method: string, path: string, body?: object) =>
    server.fetch(`${home.path}/expenses/${id}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Origin: TEST_SETTINGS.APP_URL,
        Cookie: home.owner,
      },
      ...(body && { body: JSON.stringify(body) }),
    });

  const changed = await send("PUT", "", { ...content, amountMinor: 1350, version: 1 });
  const deleted = await send("DELETE", "?version=2");
  const restored = await send("POST", "/restore", { version: 3 });

  expect(await changed.json()).toMatchObject({ amountMinor: 1350, version: 2 });
  expect(await deleted.json()).toEqual({ version: 3 });
  expect(await restored.json()).toEqual({ id, ...content, amountMinor: 1350, version: 4 });
});
