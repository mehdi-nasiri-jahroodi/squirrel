import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { EXPENSES, month, OAK, openExpenses, PHONE, readAddress, SAM } from "./expenses-page.ts";
import { chooseInProfile } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";
import { buildExpense, type HomeOfPerson } from "./signed-in-as.ts";

// Filters and search, alone and together with one day.
const getPage = openApp();
const NOW = "2027-01-16T12:00Z";
const MIKA = { id: "mika", displayName: "Mika", type: "child" } as const;
const SHOES = buildExpense(OAK, {
  date: "2027-01-14",
  amountMinor: 6000,
  categoryId: "shopping",
  description: "Shoes",
  forWhom: MIKA.id,
});
const ALL = [...EXPENSES, SHOES];

const openAll = (page: Page, settings: Partial<HomeOfPerson> = {}, search = "") =>
  openExpenses(page, NOW, { others: [SAM, MIKA], expenses: ALL, ...settings }, search);
const readTitles = (page: Page) =>
  page.locator("main section").getByRole("listitem").allInnerTexts();
const readTotal = (page: Page) => page.locator("main [aria-live]").innerText();
const searchField = (page: Page) => page.getByRole("searchbox", { name: "Search expenses" });
const filters = (page: Page) => page.getByRole("group", { name: "Filters" });
const panel = (page: Page) => page.getByRole("dialog", { name: "Filter" });

async function choose(page: Page, filter: string, option: string) {
  await filters(page).getByRole("button", { name: filter }).click();
  await page.getByRole("menuitemcheckbox", { name: option, exact: true }).click();
  await page.getByRole("menu").waitFor({ state: "detached" });
}

test("with a category, the total is the one of the category, lowered by its refund", async () => {
  const page = getPage();
  await openAll(page);
  expect(await readTotal(page)).toBe("Total spent in January\n€81.20");
  const readTop = async () => (await filters(page).boundingBox())?.y;
  const top = await readTop();
  await choose(page, "Category", "Shopping");
  expect(await readTop()).toBe(top);

  expect(await readTotal(page)).toBe("Total spent in January\n2 of 4 expenses\n€35.00");
  expect(await readTitles(page)).toEqual([
    "Shopping\nSam, Returned shoes\n-€25.00",
    "Shopping\nAlex in Oak Street, Shoes\n€60.00",
  ]);
  // What is chosen is named, and the word for the filter stays.
  await button(page, "Category: Shopping").waitFor();

  await choose(page, "Category: Shopping", "All expenses");
  await button(page, "Category").waitFor();
  expect(await readTitles(page)).toHaveLength(4);
}, 30_000);

test("filters, search and one day work together, and each can be taken away", async () => {
  const page = getPage();
  await openAll(page);
  await choose(page, "Category", "Shopping");
  await searchField(page).fill("SHOES");
  expect(await readTotal(page)).toContain("2 of 4 expenses\n€35.00");
  await choose(page, "Paid by", "Sam");
  expect(await readTotal(page)).toContain("1 of 4 expenses\n-€25.00");
  // A search can be private.
  expect(await readAddress(page)).not.toContain("?");

  await button(page, "January 2027").click();
  // The dots show every day with expenses, also those the filters hide.
  await button(page, "Saturday 16 January, has expenses").click();
  await month(page, "16 January 2027").waitFor();
  expect(await readTotal(page)).toBe("Total spent on Saturday 16 January\n0 of 2 expenses\n€0.00");
  await page.getByText("No expenses found").waitFor();

  await button(page, "Previous day").click();
  await month(page, "15 January 2027").waitFor();
  expect(await readTotal(page)).toContain("1 of 1 expense\n-€25.00");

  await button(page, "Show all of January").click();
  await month(page, "January 2027").waitFor();
  expect(await readTotal(page)).toContain("1 of 4 expenses\n-€25.00");
  // Clears only the filters. The search has its own button.
  await button(page, "Clear filters").click();
  expect(await readTotal(page)).toContain("2 of 4 expenses\n€35.00");
  expect(await hasFocus(page.getByRole("main"))).toBe(true);
  await button(page, "Clear").click();
  expect(await readTotal(page)).toBe("Total spent in January\n€81.20");
}, 30_000);

test("the filters stay in another month, and with a start day of 25 the total fits its rows", async () => {
  const page = getPage();
  const expenses = [
    buildExpense(OAK, { date: "2027-01-31", amountMinor: 900, categoryId: "car" }),
    buildExpense(OAK, { date: "2027-01-25", amountMinor: 200, categoryId: "groceries" }),
  ];
  await openAll(page, { monthStartDay: 25, expenses }, "?month=2027-02");
  await choose(page, "Category", "Groceries");
  expect(await readTotal(page)).toBe("Total spent in February\n1 of 2 expenses\n€2.00");
  await button(page, "Next month").click();
  await month(page, "March 2027").waitFor();
  await button(page, "Category: Groceries").waitFor();
}, 30_000);

test("for whom tells everyone from one person, and only adults can have paid", async () => {
  const page = getPage();
  await openAll(page);
  await filters(page).getByRole("button", { name: "Paid by" }).click();
  expect(await page.getByRole("menuitemcheckbox").allInnerTexts()).toEqual([
    "Anyone",
    "Alex in Oak Street",
    "Sam",
  ]);
  await page.keyboard.press("Escape");
  await choose(page, "Paid by", "Sam");
  await choose(page, "Paid by: Sam", "Anyone");
  expect(await readTitles(page)).toHaveLength(4);
  await choose(page, "For whom", "Everyone");
  expect(await readTitles(page)).toHaveLength(3);
  await choose(page, "For whom: Everyone", "Mika");
  expect(await readTitles(page)).toHaveLength(1);
  await choose(page, "For whom: Mika", "All expenses");
  expect(await readTitles(page)).toHaveLength(4);
}, 30_000);

test.each([
  { filter: false, search: "pizza", clear: "Clear search" },
  { filter: true, search: "", clear: "Clear filters" },
  { filter: true, search: "pizza", clear: "Clear filters and search" },
])(
  "an empty result offers $clear",
  async ({ filter, search, clear }) => {
    const page = getPage();
    await openAll(page);
    if (filter) await choose(page, "Category", "Pets");
    await searchField(page).fill(search);
    await page.getByText("No expenses found").waitFor();
    await button(page, clear).last().click();
    expect(await readTitles(page)).toHaveLength(4);
    expect(await hasFocus(page.getByRole("main"))).toBe(true);
  },
  30_000,
);

test("a month without expenses says so, also with a filter", async () => {
  const page = getPage();
  await openAll(page, { expenses: [] });
  await choose(page, "Category", "Pets");
  await page.getByText("No expenses in January").waitFor();
  expect(await page.getByText("No expenses found").count()).toBe(0);
});

test("two people with the same name are two choices", async () => {
  const page = getPage();
  const twin = { ...SAM, id: "other-sam" };
  await openAll(page, { others: [SAM, twin] });
  await filters(page).getByRole("button", { name: "Paid by" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Sam" }).last().click();
  await page.getByText("No expenses found").waitFor();
});

test("filters and search work with the keyboard alone", async () => {
  const page = getPage();
  await openAll(page);
  await button(page, "Category").focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menu").waitFor();
  // Slowly, because the menu moves the focus a moment after each key.
  await page.keyboard.type("Shop", { delay: 50 });
  await page.waitForFunction(() => document.activeElement?.textContent === "Shopping");
  await page.keyboard.press("Enter");
  const chosen = button(page, "Category: Shopping");
  await chosen.waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent === "Category: Shopping");
  for (let step = 0; step < 4; step += 1) await page.keyboard.press("Tab");
  expect(await hasFocus(searchField(page))).toBe(true);
  await page.keyboard.type("returned");
  expect(await readTitles(page)).toHaveLength(1);
}, 30_000);

test("on a phone, one panel holds the filters, and a tap removes a chosen one", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  await openAll(page);
  await button(page, "Filter").click();
  expect(await panel(page).getByRole("button", { name: "Paid by" }).innerText()).toContain(
    "Anyone",
  );
  await panel(page).getByRole("button", { name: "Category" }).click();
  await page
    .getByRole("dialog", { name: "Category" })
    .getByRole("button", { name: "Shopping" })
    .click();
  // The button says what will be there, before the panel is closed.
  await button(page, "Show 2 expenses").waitFor();
  await panel(page).getByRole("button", { name: "Paid by" }).click();
  await page.getByRole("dialog", { name: "Paid by" }).getByRole("button", { name: "Sam" }).click();
  await button(page, "Show 1 expense").click();
  await panel(page).waitFor({ state: "detached" });
  expect(await readTitles(page)).toHaveLength(1);

  await button(page, "Category: Shopping, remove").click();
  expect(await readTotal(page)).toContain("2 of 4 expenses");
  await button(page, "Filter").click();
  await panel(page).getByRole("button", { name: "Clear filters" }).click();
  await button(page, "Show 4 expenses").click();
  await panel(page).waitFor({ state: "detached" });
  expect(await button(page, "Paid by: Sam, remove").count()).toBe(0);
}, 30_000);

test("on a phone, a button opens the search ready to type, and closing it ends the search", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  await openAll(page);
  expect(await searchField(page).isVisible()).toBe(false);
  await button(page, "Search").click();
  expect(await hasFocus(searchField(page))).toBe(true);
  await page.keyboard.type("supermarket");
  expect(await readTitles(page)).toHaveLength(1);
  await button(page, "Close search").click();
  expect(await readTitles(page)).toHaveLength(4);
  expect(await searchField(page).isVisible()).toBe(false);
}, 30_000);

test("on a phone, a search from before stays open while its text is replaced", async () => {
  const page = getPage();
  await openAll(page);
  await searchField(page).fill("pizza");
  await chooseInProfile(page, "People");
  await page.getByRole("main", { name: /^People/ }).waitFor();
  await page.goBack();
  await month(page, "January 2027").waitFor();
  await page.setViewportSize(PHONE);

  await searchField(page).focus();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Backspace");
  expect(await readTitles(page)).toHaveLength(4);
  expect(await hasFocus(searchField(page))).toBe(true);
  await page.keyboard.type("shoes");
  expect(await readTitles(page)).toHaveLength(2);
  await button(page, "Clear").click();
  expect(await searchField(page).isVisible()).toBe(true);
}, 30_000);

test("on a phone, the panel names no number while the expenses are not loaded", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  await openAll(page);
  await page.route("**/api/**/expenses?*", (route) =>
    route.fulfill({ status: 429, json: { code: "too_many_requests", requestId: "a1b2" } }),
  );
  await page.reload();
  await page.getByText("The expenses could not be loaded.").waitFor();
  await button(page, "Filter").click();
  await button(page, "Show expenses").click();
  await panel(page).waitFor({ state: "detached" });
}, 30_000);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake with filters in $colorScheme, $direction, and they fit",
  async ({ colorScheme, direction }) => {
    const page = getPage();
    await page.emulateMedia({ colorScheme });
    const long = { ...SAM, displayName: "Maximilianevonundzuderlangenstrasse".repeat(2) };
    await openAll(page, { others: [long, MIKA] }, "?day=2027-01-15");
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    await choose(page, "Paid by", long.displayName);
    await searchField(page).fill("shoes");
    const check = async (width: number, part = "body") => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const { violations } = await new AxeBuilder({ page }).include(part).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    };
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      await check(width);
      if (width < 768) await button(page, "Filter").click();
      else await button(page, "Category").click();
      await page.locator("[role=dialog], [role=menu]").waitFor();
      await check(width, width < 768 ? "[role=dialog]" : "[role=menu]");
      await page.keyboard.press("Escape");
      await page.locator("[role=dialog], [role=menu]").waitFor({ state: "detached" });
    }
    await searchField(page).fill("nothing");
    await page.getByText("No expenses found").waitFor();
    await check(1280);
  },
  30_000,
);
