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
import { createTestServer } from "@cloudflare/test-server";
import { apiErrorSchema } from "@squirrel/schemas";
import { eq } from "drizzle-orm";
import { createApp } from "../app";
import { createDb } from "../db/client";
import { category, household, member, user } from "../db/schema";
import { ALEX, buildSampleData, ROBIN } from "../db/seed";
import type { SignedInPerson } from "./api-env";
import { requireHousehold, requireUser } from "./household-check";
import { findOwnCategory, findOwnMember } from "./own-rows";

const server = createTestServer({
  workers: [{ projectDir: `${import.meta.dir}/../../../web` }],
});
let database: D1Database;
let log: Mock<typeof console.log>;

const alex = signIn(ALEX);
const robin = signIn(ROBIN);
const newcomer: SignedInPerson = { userId: "user-new", member: null };

function signIn({ userId, memberId, householdId }: typeof ALEX): SignedInPerson {
  return { userId, member: { id: memberId, householdId } };
}

beforeAll(async () => {
  await server.listen();
  const worker = server.getWorker();
  await worker.applyD1Migrations("DB", { dir: `${import.meta.dir}/../../migrations` });
  database = (await worker.getEnv<{ DB: D1Database }>()).DB;
  for (const insert of buildSampleData(createDb(database))) await insert;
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

// Trial routes, because no real route takes the ID of a member or category yet.
async function request(path: string, person?: SignedInPerson) {
  const app = createApp();
  app.use("/api/trial/*", async (context, next) => {
    if (person) context.set("person", person);
    await next();
  });
  app.get("/api/trial/user", requireUser, (context) => context.json(context.get("userId")));
  app.get("/api/trial/household", requireHousehold, (context) =>
    context.json({ householdId: context.get("householdId"), memberId: context.get("memberId") }),
  );
  app.get("/api/trial/members/:id", requireHousehold, async (context) => {
    const { db, householdId } = context.var;
    return context.json((await findOwnMember(db, householdId, context.req.param("id"))).id);
  });
  app.get("/api/trial/categories/:id", requireHousehold, async (context) => {
    const { db, householdId } = context.var;
    return context.json((await findOwnCategory(db, householdId, context.req.param("id"))).id);
  });

  const env = { DB: database, SIGNED_OUT_LIMIT: { limit: async () => ({ success: true }) } };
  const response = await app.request(`/api/trial/${path}`, {}, env);
  return { status: response.status, body: await response.json() };
}

async function requestFailure(path: string, person?: SignedInPerson) {
  const { status, body } = await request(path, person);
  return { status, code: apiErrorSchema.parse(body).code };
}

test.each(["user", "household", `members/${ALEX.memberId}`])(
  "without a sign-in, %s answers not_signed_in",
  async (path) => {
    expect(await requestFailure(path)).toEqual({ status: 401, code: "not_signed_in" });
  },
);

test("a person without a household reaches only the routes for setting one up", async () => {
  expect(await request("user", newcomer)).toEqual({ status: 200, body: "user-new" });
  expect(await requestFailure("household", newcomer)).toEqual({
    status: 403,
    code: "no_household",
  });
});

test("the household is the one of the signed-in person, whatever the address says", async () => {
  const { body } = await request(`household?householdId=${ROBIN.householdId}`, alex);

  expect(body).toEqual({ householdId: ALEX.householdId, memberId: ALEX.memberId });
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
  const own = await request(`${row.path}/${row.alexId}`, alex);
  const foreign = await requestFailure(`${row.path}/${row.alexId}`, robin);
  const unknown = await requestFailure(`${row.path}/unknown`, robin);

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

test("the database refuses a second household for the same login", async () => {
  const joinSecondHousehold = database
    .prepare(
      "INSERT INTO member (id, household_id, user_id, display_name, type, created_at, updated_at) VALUES ('second', ?, ?, 'Alex', 'adult', 0, 0)",
    )
    .bind(ROBIN.householdId, ALEX.userId)
    .run();

  await expect(joinSecondHousehold).rejects.toThrow("UNIQUE");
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
  const { db, userId, memberId, householdId } = await addHousehold("sam");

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
