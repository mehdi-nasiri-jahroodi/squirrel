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
import { createDb } from "../../db/client";
import { expense } from "../../db/schema";
import { createApiServer, migrateDatabase } from "../../testing/api-server";
import { createExpenseClient } from "../../testing/expense-client";
import { createHomeClient } from "../../testing/home-client";
import { createSignInClient } from "../../testing/sign-in-client";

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

const openHome = async () => createExpenseClient(client, await homes.createSharedHome());
type Home = Awaited<ReturnType<typeof openHome>>;

// Only the categories that were used.
async function readUses(home: Home, cookie = home.owner) {
  // Safe assertion: this is what the route answers to someone in the home.
  const { categories } = (await (await client.get(home.path, cookie)).json()) as {
    categories: { defaultKey: string; recentUses: number }[];
  };
  const used = categories.filter(({ recentUses }) => recentUses > 0);
  return Object.fromEntries(used.map(({ defaultKey, recentUses }) => [defaultKey, recentUses]));
}

// Straight into the database, because 100 requests a minute are allowed.
async function saveMany(home: Home, key: string, date: string, count: number) {
  const db = createDb(database);
  const insert = () =>
    db.insert(expense).values({
      ...home.build({ categoryId: home.findCategoryId(key), date }),
      householdId: home.id,
    });
  await db.batch([insert(), ...Array.from({ length: count - 1 }, insert)]);
}

test("the uses of everyone in the home are counted together, and both see the same", async () => {
  const home = await openHome();
  const samId = (await home.findMember("Sam")).id;
  const categoryId = home.findCategoryId("pets");
  expect(await readUses(home)).toEqual({});

  await home.add(home.build({ categoryId }));
  await home.add(home.build({ categoryId, paidBy: samId }), home.sam);
  await home.add(home.build());

  expect(await readUses(home)).toEqual({ pets: 2, groceries: 1 });
  expect(await readUses(home, home.sam)).toEqual({ pets: 2, groceries: 1 });
});

test("only the last 100 expenses count, by their date", async () => {
  const home = await openHome();
  await saveMany(home, "groceries", "2027-01-10", 70);
  await saveMany(home, "car", "2027-01-20", 60);

  expect(await readUses(home)).toEqual({ car: 60, groceries: 40 });
});

test("a deleted expense and those of another home do not count", async () => {
  const home = await openHome();
  const other = await openHome();
  await other.add(other.build());
  const deleted = home.build();
  await home.add(deleted);
  await home.add(home.build({ categoryId: home.findCategoryId("car") }));
  await home.remove(deleted.id, 1);

  expect(await readUses(home)).toEqual({ car: 1 });
});
