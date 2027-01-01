import {
  type BudgetMonth,
  type CategoryKey,
  type Currency,
  STARTING_CATEGORY_KEYS,
} from "@squirrel/schemas";
import type { Db } from "./client";
import { account, category, expense, household, member, user } from "./schema";

// Invented data for local use and tests. Two households, so a test can try to reach the other one.
export const ALEX = { userId: "user-alex", memberId: "member-alex", householdId: "home-alex" };
export const ROBIN = { userId: "user-robin", memberId: "member-robin", householdId: "home-robin" };
// An adult in the home of Alex, without a login.
export const SAM = { memberId: "member-sam" };
// A child in the home of Alex.
export const MIKA = { memberId: "member-mika" };
// Signed in, but without a household yet.
export const NOOR = { userId: "user-noor" };

// One insert for each row, because D1 allows only 100 values in a statement.
function buildCategories(db: Db, householdId: string) {
  return STARTING_CATEGORY_KEYS.map((defaultKey, sortOrder) =>
    db
      .insert(category)
      .values({ id: `${householdId}-${defaultKey}`, householdId, defaultKey, sortOrder }),
  );
}

type SampleExpense = Pick<
  typeof expense.$inferInsert,
  "date" | "amountMinor" | "paidBy" | "description" | "forWhom"
> & { category: CategoryKey };

// One insert for each row here too, and a field without a value is left out: db:reset cannot send
// empty values.
const buildExpenses = (db: Db, home: typeof ALEX, currency: Currency, expenses: SampleExpense[]) =>
  expenses.map(({ category: key, ...values }) =>
    db.insert(expense).values({
      ...values,
      householdId: home.householdId,
      categoryId: `${home.householdId}-${key}`,
      currency,
      createdBy: home.memberId,
    }),
  );

const buildSampleExpenses = (db: Db, month: BudgetMonth) => [
  ...buildExpenses(db, ALEX, "EUR", [
    {
      category: "groceries",
      date: `${month}-02`,
      amountMinor: 4620,
      paidBy: ALEX.memberId,
      description: "Weekly shop",
    },
    { category: "dining_out", date: `${month}-02`, amountMinor: 2850, paidBy: SAM.memberId },
    {
      category: "shopping",
      date: `${month}-05`,
      amountMinor: 6000,
      paidBy: SAM.memberId,
      description: "Winter shoes",
      forWhom: MIKA.memberId,
    },
    {
      category: "shopping",
      date: `${month}-09`,
      amountMinor: -2000,
      paidBy: SAM.memberId,
      description: "Shoes, part refund",
      forWhom: MIKA.memberId,
    },
  ]),
  ...buildExpenses(db, ROBIN, "USD", [
    { category: "car", date: `${month}-03`, amountMinor: 3900, paidBy: ROBIN.memberId },
  ]),
];

// The month is where the expenses are, so a local database can show them on opening the app.
export function buildSampleData(db: Db, month: BudgetMonth) {
  return [
    db.insert(user).values([
      { id: ALEX.userId, name: "Alex Example", email: "alex@example.com" },
      { id: ROBIN.userId, name: "Robin Example", email: "robin@example.com" },
      { id: NOOR.userId, name: "Noor Example", email: "noor@example.com" },
    ]),
    // A person without a way to sign in counts as an interrupted registration and can be deleted.
    db.insert(account).values(
      [ALEX, ROBIN, NOOR].map(({ userId }) => ({
        id: `account-${userId}`,
        userId,
        providerId: "sample",
        accountId: userId,
      })),
    ),
    db.insert(household).values([
      {
        id: ALEX.householdId,
        name: "Our home",
        displayCurrency: "EUR",
        timeZone: "Europe/Berlin",
      },
      {
        id: ROBIN.householdId,
        name: "Robin's place",
        displayCurrency: "USD",
        timeZone: "America/New_York",
      },
    ]),
    db.insert(member).values([
      {
        id: ALEX.memberId,
        householdId: ALEX.householdId,
        userId: ALEX.userId,
        displayName: "Alex",
        type: "adult",
        role: "owner",
      },
      // Can be invited.
      { id: SAM.memberId, householdId: ALEX.householdId, displayName: "Sam", type: "adult" },
      { id: MIKA.memberId, householdId: ALEX.householdId, displayName: "Mika", type: "child" },
      { householdId: ALEX.householdId, displayName: "Biscuit", type: "pet" },
      {
        id: ROBIN.memberId,
        householdId: ROBIN.householdId,
        userId: ROBIN.userId,
        displayName: "Robin",
        type: "adult",
        role: "owner",
      },
    ]),
    ...buildCategories(db, ALEX.householdId),
    ...buildCategories(db, ROBIN.householdId),
    ...buildSampleExpenses(db, month),
  ];
}
