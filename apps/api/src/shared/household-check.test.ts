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
import { apiErrorSchema } from "@squirrel/schemas";
import { eq } from "drizzle-orm";
import { createApp } from "../app";
import { createDb } from "../db/client";
import { category, household, member, user } from "../db/schema";
import { ALEX, buildSampleData, ROBIN } from "../db/seed";
import { buildBindings, createApiServer, migrateDatabase } from "../testing/api-server";
import { requireHousehold, requireUser } from "./household-check";
import { findOwnCategory, findOwnMember } from "./own-rows";

const server = createApiServer();
let database: D1Database;
let log: Mock<typeof console.log>;

beforeAll(async () => {
  await server.listen();
  database = await migrateDatabase(server);
  for (const insert of buildSampleData(createDb(database), "2027-01")) await insert;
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

// Trial routes, so the check is tested without the rules of a feature.
async function request(path: string, userId?: string) {
  const app = createApp();
  app.use("/api/trial/*", async (context, next) => {
    if (userId) context.set("person", { userId });
    await next();
  });
  app.get("/api/trial/user", requireUser, (context) => context.json(context.get("userId")));
  app.get("/api/trial/households/:householdId", requireHousehold, (context) =>
    context.json({ householdId: context.get("householdId"), memberId: context.get("memberId") }),
  );
  app.get("/api/trial/households/:householdId/members/:id", requireHousehold, async (context) => {
    const { db, householdId } = context.var;
    return context.json((await findOwnMember(db, householdId, context.req.param("id"))).id);
  });
  app.get(
    "/api/trial/households/:householdId/categories/:id",
    requireHousehold,
    async (context) => {
      const { db, householdId } = context.var;
      return context.json((await findOwnCategory(db, householdId, context.req.param("id"))).id);
    },
  );

  const response = await app.request(`/api/trial/${path}`, {}, buildBindings({ DB: database }));
  return { status: response.status, body: await response.json() };
}

async function requestFailure(path: string, userId?: string) {
  const { status, body } = await request(path, userId);
  return { status, code: apiErrorSchema.parse(body).code };
}

const homeOf = ({ householdId }: typeof ALEX) => `households/${householdId}`;

test.each(["user", homeOf(ALEX), `${homeOf(ALEX)}/members/${ALEX.memberId}`])(
  "without a sign-in, %s answers not_signed_in",
  async (path) => {
    expect(await requestFailure(path)).toEqual({ status: 401, code: "not_signed_in" });
  },
);

test("a person without a household reaches only what belongs to no household", async () => {
  expect(await request("user", "user-new")).toEqual({ status: 200, body: "user-new" });
  expect(await requestFailure(homeOf(ALEX), "user-new")).toEqual({
    status: 404,
    code: "household_not_found",
  });
});

test("the check finds out who the person is in the household of the address", async () => {
  const { body } = await request(homeOf(ALEX), ALEX.userId);

  expect(body).toEqual({ householdId: ALEX.householdId, memberId: ALEX.memberId });
});

test("a household of others is refused like one that does not exist", async () => {
  const foreign = await requestFailure(homeOf(ALEX), ROBIN.userId);
  const unknown = await requestFailure("households/unknown", ROBIN.userId);

  expect(foreign).toEqual({ status: 404, code: "household_not_found" });
  expect(foreign).toEqual(unknown);
});

test("an archived member no longer reaches the household", async () => {
  const { db, userId, memberId, householdId } = await addHousehold("former");
  expect((await request(`households/${householdId}`, userId)).status).toBe(200);

  await db.update(member).set({ archivedAt: new Date() }).where(eq(member.id, memberId));

  expect(await requestFailure(`households/${householdId}`, userId)).toEqual({
    status: 404,
    code: "household_not_found",
  });
});

test("the log names the household only after the check", async () => {
  await request(homeOf(ALEX), ALEX.userId);
  await request(homeOf(ALEX), ROBIN.userId);

  expect(log.mock.calls).toEqual([
    [expect.objectContaining({ userId: ALEX.userId, householdId: ALEX.householdId })],
    [expect.objectContaining({ userId: ROBIN.userId, householdId: undefined })],
  ]);
  expect(JSON.stringify(log.mock.calls[1])).not.toContain(ALEX.householdId);
});

test.each([
  {
    kind: "member",
    path: "members",
    alexId: ALEX.memberId,
    code: "member_not_found" as const,
  },
  {
    kind: "category",
    path: "categories",
    alexId: `${ALEX.householdId}-rent`,
    code: "category_not_found" as const,
  },
])("a $kind of another household is refused like one that does not exist", async (row) => {
  const own = await request(`${homeOf(ALEX)}/${row.path}/${row.alexId}`, ALEX.userId);
  const foreign = await requestFailure(`${homeOf(ROBIN)}/${row.path}/${row.alexId}`, ROBIN.userId);
  const unknown = await requestFailure(`${homeOf(ROBIN)}/${row.path}/unknown`, ROBIN.userId);

  expect(own).toEqual({ status: 200, body: row.alexId });
  expect(foreign).toEqual({ status: 404, code: row.code });
  expect(foreign).toEqual(unknown);
});

test("the database refuses a row that combines two households", async () => {
  // Built like the later tables, such as expense.
  await database.exec(
    "CREATE TABLE trial (household_id text NOT NULL, member_id text NOT NULL, category_id text NOT NULL, FOREIGN KEY (household_id, member_id) REFERENCES member (household_id, id), FOREIGN KEY (household_id, category_id) REFERENCES category (household_id, id))",
  );
  const insert = (memberId: string, categoryId: string) =>
    database
      .prepare("INSERT INTO trial VALUES (?, ?, ?)")
      .bind(ALEX.householdId, memberId, categoryId)
      .run();
  const [ownCategory, foreignCategory] = [ALEX, ROBIN].map((home) => `${home.householdId}-rent`);
  if (!ownCategory || !foreignCategory) throw new Error("The sample data has no categories");

  expect((await insert(ALEX.memberId, ownCategory)).success).toBe(true);
  await expect(insert(ROBIN.memberId, ownCategory)).rejects.toThrow("FOREIGN KEY");
  await expect(insert(ALEX.memberId, foreignCategory)).rejects.toThrow("FOREIGN KEY");
});

test("one login can be in several households, but only once in each", async () => {
  const { db, userId, householdId } = await addHousehold("kit");
  const join = (home: string) =>
    db.insert(member).values({ householdId: home, userId, displayName: "Kit", type: "adult" });

  await join(ROBIN.householdId);

  await expect(join(householdId).run()).rejects.toThrow();
  expect(await db.$count(member, eq(member.userId, userId))).toBe(2);
});

test("the database refuses the same starting category twice in a household", async () => {
  const addSecondRent = database
    .prepare(
      "INSERT INTO category (id, household_id, default_key, sort_order, created_at, updated_at) VALUES ('second', ?, 'rent', 99, 0, 0)",
    )
    .bind(ALEX.householdId)
    .run();

  await expect(addSecondRent).rejects.toThrow("UNIQUE");
});

// A household of its own, so deleting it does not disturb the other tests.
async function addHousehold(name: string) {
  const db = createDb(database);
  const ids = { userId: `user-${name}`, memberId: `member-${name}`, householdId: `home-${name}` };
  await db.batch([
    db.insert(user).values({ id: ids.userId, name, email: `${name}@example.com` }),
    db
      .insert(household)
      .values({ id: ids.householdId, name, displayCurrency: "EUR", timeZone: "Europe/Berlin" }),
    db.insert(member).values({
      id: ids.memberId,
      householdId: ids.householdId,
      userId: ids.userId,
      displayName: name,
      type: "adult",
      role: "owner",
    }),
    db.insert(category).values({ householdId: ids.householdId, defaultKey: "rent", sortOrder: 0 }),
  ]);
  return { db, ...ids };
}

test("deleting a login keeps the member without it", async () => {
  const { db, userId, memberId, householdId } = await addHousehold("lou");

  await db.delete(user).where(eq(user.id, userId));

  expect(await findOwnMember(db, householdId, memberId)).toMatchObject({ userId: null });
});

test("deleting a household deletes its members and categories, and no others", async () => {
  const { db, householdId } = await addHousehold("kim");
  const membersBefore = await db.$count(member);
  const categoriesBefore = await db.$count(category);

  await db.delete(household).where(eq(household.id, householdId));

  expect(await db.$count(member, eq(member.householdId, householdId))).toBe(0);
  expect(await db.$count(category, eq(category.householdId, householdId))).toBe(0);
  expect(await db.$count(member)).toBe(membersBefore - 1);
  expect(await db.$count(category)).toBe(categoriesBefore - 1);
});
