import { AxeBuilder } from "@axe-core/playwright";
import { MAX_DESCRIPTION_LENGTH } from "@squirrel/schemas";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import {
  EXPENSES,
  LIST_WIDTH,
  month,
  OAK,
  openExpenses as openPage,
  PATH,
  PHONE,
  readAddress,
  readPeriod,
} from "./expenses-page.ts";
import { createHome, register } from "./joining-steps.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";
import { buildExpense } from "./signed-in-as.ts";

// The expenses of a month. The tests about rows are about the list; expense-table.test.ts has the table.
const getPage = openApp();
const openExpenses = async (...settings: OpenSettings) => {
  const page = getPage();
  return { page, period: await openPage(page, ...settings) };
};
type OpenSettings = Parameters<typeof openPage> extends [Page, ...infer Rest] ? Rest : never;

test("expenses of the real API are shown in their month, and only there", async () => {
  await getPage().setViewportSize(LIST_WIDTH);
  const page = getPage();
  await page.goto("/register");
  await register(page, "alex@example.com");
  await createHome(page, OAK);
  await page.getByText("No expenses in").waitFor();
  const today = await page.evaluate(async () => {
    const path = `/api${location.pathname.replace("homes", "households").replace("/expenses", "")}`;
    const home = await (await fetch(path)).json();
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: home.timeZone }).format(new Date());
    const save = (values: object) =>
      fetch(`${path}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: crypto.randomUUID(),
          date,
          currency: "EUR",
          categoryId: home.categories.find(
            ({ defaultKey }: { defaultKey: string }) => defaultKey === "groceries",
          ).id,
          description: null,
          paidBy: home.members[0].id,
          forWhom: null,
          ...values,
        }),
      });
    await save({ amountMinor: 4620, description: "Weekly shop" });
    await save({ amountMinor: -620 });
    return date;
  });

  await page.reload();
  await page.getByRole("heading", { name: "Today" }).waitFor();
  expect(await page.getByRole("main").getByRole("listitem").allInnerTexts()).toEqual([
    "Groceries\nAlex\n-€6.20",
    "Groceries\nAlex, Weekly shop\n€46.20",
  ]);
  expect(await page.getByText("€40.00").count()).toBe(2);

  await button(page, "Previous month").click();
  await page.getByText("No expenses in").waitFor();
  expect(await readAddress(page)).not.toContain(today.slice(0, 7));
}, 30_000);

test("rows stand under their day, with a total for each day and the month", async () => {
  await getPage().setViewportSize(LIST_WIDTH);
  const { page, period } = await openExpenses("2027-01-16T12:00Z");
  await month(page, "January 2027").waitFor();
  expect(period).toEqual({ start: "2027-01-01", end: "2027-01-31" });

  expect(await page.locator("main section").allInnerTexts()).toEqual([
    "Today\n€46.20\nGroceries\nSam, Supermarket\n€34.20\nDining out\nAlex in Oak Street\n€12.00",
    "Friday 15 January\n-€25.00\nShopping\nSam, Returned shoes\n-€25.00",
  ]);
  const total = page.locator("main [aria-live]");
  expect(await total.innerText()).toBe("Total spent in January\n€21.20");
});

test("a payer who is not loaded yet leaves no empty comma", async () => {
  await getPage().setViewportSize(LIST_WIDTH);
  const unknown = { paidBy: "new-person", date: "2027-01-16", amountMinor: 1200 };
  const { page } = await openExpenses("2027-01-16T12:00Z", {
    expenses: [buildExpense(OAK, { ...unknown, description: "Lunch" }), buildExpense(OAK, unknown)],
  });
  const rows = page.getByRole("main").getByRole("listitem");
  await rows.first().waitFor();
  expect(await rows.allInnerTexts()).toEqual(["Rent\nLunch\n€12.00", "Rent\n€12.00"]);
});

test.each([
  { kind: "many words", note: "Bread and cheese ".repeat(12).slice(0, MAX_DESCRIPTION_LENGTH - 1) },
  { kind: "one word", note: "x".repeat(MAX_DESCRIPTION_LENGTH) },
])("on a phone, the longest note of $kind is shown whole beside its amount", async ({ note }) => {
  await getPage().setViewportSize(PHONE);
  const { page } = await openExpenses("2027-01-16T12:00Z", {
    expenses: [buildExpense(OAK, { description: note, amountMinor: 123456 })],
  });
  const row = page.getByRole("main").getByRole("listitem");
  const text = row.getByText(note);
  const [whole, shown, amount] = [
    await row.boundingBox(),
    await text.boundingBox(),
    await row.getByText("€1,234.56").boundingBox(),
  ];
  if (!whole || !shown || !amount) throw new Error("A part of the row is not visible");
  expect(whole.x + whole.width).toBe(PHONE.width - 16);
  expect(shown.x + shown.width).toBeLessThanOrEqual(amount.x);
  expect(amount.x + amount.width).toBe(whole.x + whole.width - 16);
  expect(await text.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
});

test.each([
  // 01:30 on 1 February in Tehran.
  { now: "2027-01-31T22:00Z", shown: "January 2027", start: "2027-01-01" },
  { now: "2027-01-31T23:00Z", shown: "February 2027", start: "2027-02-01" },
])("at $now, the month is the one of the home: $shown", async ({ now, shown, start }) => {
  const { page, period } = await openExpenses(now);
  await month(page, shown).waitFor();
  expect(period.start).toBe(start);
});

test("a month that starts on day 25 is loaded and named as the budget month", async () => {
  const { page, period } = await openExpenses("2027-01-25T12:00Z", { monthStartDay: 25 });
  await month(page, "February 2027").waitFor();
  expect(period).toEqual({ start: "2027-01-25", end: "2027-02-24" });

  const request = page.waitForRequest("**/api/**/expenses?*");
  await button(page, "Previous month").click();
  await month(page, "January 2027").waitFor();
  expect(readPeriod((await request).url())).toEqual({ start: "2026-12-25", end: "2027-01-24" });
});

test("the arrows keep the focus, and the month stays after a reload and with the back button", async () => {
  const { page } = await openExpenses("2027-01-16T12:00Z");
  const previous = button(page, "Previous month");
  await previous.focus();
  await page.keyboard.press("Enter");
  await month(page, "December 2026").waitFor();
  await page.getByText("Total spent in December 2026").waitFor();
  expect(await hasFocus(previous)).toBe(true);
  await page.keyboard.press("Enter");
  await month(page, "November 2026").waitFor();
  expect(await readAddress(page)).toBe(`${PATH}?month=2026-11`);

  await page.reload();
  await month(page, "November 2026").waitFor();
  await page.goBack();
  await month(page, "December 2026").waitFor();
  await button(page, "Next month").click();
  await month(page, "January 2027").waitFor();

  await previous.click();
  await month(page, "December 2026").waitFor();
  await page.getByRole("link", { name: "Expenses" }).click();
  await month(page, "January 2027").waitFor();
  expect(await readAddress(page)).toBe(PATH);
}, 30_000);

test.each(["?month=2027-13", "?month=never", "?month=1999-12"])(
  "the wrong month %s shows the current one",
  async (search) => {
    const { page } = await openExpenses("2027-01-16T12:00Z", {}, search);
    await month(page, "January 2027").waitFor();
  },
);

test("the arrows end with the last month that exists", async () => {
  const { page } = await openExpenses("2027-01-16T12:00Z", {}, "?month=2099-12");
  await month(page, "December 2099").waitFor();
  expect(await button(page, "Next month").isDisabled()).toBe(true);
  expect(await button(page, "Previous month").isDisabled()).toBe(false);
});

test.each([320, 360])(
  "on a phone %p wide, the longest month stays on one line, without arrows beside it",
  async (width) => {
    await getPage().setViewportSize({ width, height: 740 });
    const { page } = await openExpenses("2027-01-16T12:00Z", {}, "?month=2027-02");
    await month(page, "February").waitFor();
    expect(await button(page, "Next month").count()).toBe(0);
    const readHeight = async (name: string) => (await month(page, name).boundingBox())?.height;
    const height = await readHeight("February");

    await page.goto(`${PATH}?month=2027-09`);
    await month(page, "September").waitFor();
    expect(await readHeight("September")).toBe(height);
    await page.goto(`${PATH}?month=2026-09`);
    await month(page, "Sept 2026").waitFor();
    expect(await readHeight("Sept 2026")).toBe(height);
  },
  30_000,
);

test("an empty month says so", async () => {
  const { page } = await openExpenses("2027-01-16T12:00Z", { expenses: [] });
  await page.getByText("No expenses in January").waitFor();
  expect(await page.locator("main [aria-live]").innerText()).toContain("€0.00");
});

test("expenses that cannot be loaded say so and can try again", async () => {
  const { page } = await openExpenses("2027-01-16T12:00Z");
  await page.route("**/expenses?*", (route) =>
    route.fulfill({ status: 429, json: { code: "too_many_requests", requestId: "a1b2" } }),
  );
  await button(page, "Previous month").click();
  await page.getByText("The expenses could not be loaded.").waitFor();
  expect(await page.getByText("Total spent").count()).toBe(0);

  await page.unroute("**/expenses?*");
  await button(page, "Try again").click();
  await page.getByText("Supermarket").waitFor();
}, 30_000);

test("at midnight in the home, an open app shows the new month", async () => {
  const { page } = await openExpenses("2027-01-31T22:59Z");
  await month(page, "January 2027").waitFor();
  await page.clock.setFixedTime(new Date("2027-01-31T23:00Z"));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await month(page, "February 2027").waitFor();
});

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake in the month in $colorScheme, $direction, and it fits",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const long = "Lebensversicherungsbeiträge".repeat(3);
    const expenses = [...EXPENSES, buildExpense(OAK, { description: long, amountMinor: 9e11 })];
    const { page } = await openExpenses("2027-01-16T12:00Z", { expenses });
    await page.getByText(long).waitFor();
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const check = async () => {
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 740 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      }
    };
    await check();
    await page.route("**/expenses?*", (route) => route.fulfill({ json: { expenses: [] } }));
    await button(page, "Previous month").click();
    await page.getByText("No expenses in").waitFor();
    await check();
  },
  30_000,
);
