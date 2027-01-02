import type { Page } from "playwright";
import { homePage } from "./home-page.ts";
import { buildExpense, type HomeOfPerson, homeId, signInAs } from "./signed-in-as.ts";

// The page with the expenses, in a home with invented answers.
export const PHONE = { width: 360, height: 740 };
export const OAK = "Oak Street";
export const PATH = `/homes/${homeId(OAK)}/expenses`;
export const SAM = { id: "sam", displayName: "Sam", type: "adult" } as const;

export const EXPENSES = [
  buildExpense(OAK, {
    date: "2027-01-16",
    amountMinor: 3420,
    categoryId: "groceries",
    description: "Supermarket",
    paidBy: SAM.id,
  }),
  buildExpense(OAK, { date: "2027-01-16", amountMinor: 1200, categoryId: "dining_out" }),
  buildExpense(OAK, {
    date: "2027-01-15",
    amountMinor: -2500,
    categoryId: "shopping",
    description: "Returned shoes",
    paidBy: SAM.id,
  }),
];

export const month = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });
export const readAddress = (page: Page) => page.evaluate(() => location.pathname + location.search);
export const readPeriod = (address: string) => Object.fromEntries(new URL(address).searchParams);

// The title is there before the expenses are. Needed after everything that loads another month.
export const waitForExpenses = (page: Page) => page.getByText("Total spent").waitFor();

export async function openExpenses(
  page: Page,
  now: string,
  settings: Partial<HomeOfPerson> = {},
  search = "",
) {
  // The browser is in Tehran, and the home in Berlin.
  await page.clock.setFixedTime(new Date(now));
  await signInAs(page, "Alex", [{ name: OAK, others: [SAM], expenses: EXPENSES, ...settings }]);
  const request = page.waitForRequest("**/api/**/expenses?*");
  await page.goto(PATH + search);
  await homePage(page, OAK).waitFor();
  await waitForExpenses(page);
  return readPeriod((await request).url());
}
