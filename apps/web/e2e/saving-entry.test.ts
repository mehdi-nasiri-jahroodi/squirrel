import { expect, test } from "bun:test";
import type { Page } from "playwright";
import {
  chooseInEntry,
  entryButton,
  entryDate,
  entryRow,
  fillEntry,
  inEntry,
  waitForFocusOnCategory,
} from "./expense-entry-page.ts";
import { answerSaving, lose, message, PEOPLE_PATH, refuse } from "./expense-form-page.ts";
import { month, openExpenses, SAM } from "./expenses-page.ts";
import { chooseInProfile } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";

// The first row of the table while it is saving, and after that failed.
const getPage = openApp();
const NOW = "2027-01-16T12:00Z";
const MIKA = { id: "mika", displayName: "Mika", type: "child" } as const;

const openWithMika = (page: Page, search = "", now = NOW) =>
  openExpenses(page, now, { others: [SAM, MIKA] }, search);
const note = (page: Page) => inEntry(page, "Shop or note");
const readOpenFields = (page: Page) =>
  entryRow(page).locator("fieldset :is(input, button):enabled").count();

async function loseFuel(page: Page) {
  await fillEntry(page, "Fuel", "5");
  await page.keyboard.press("Enter");
  await entryRow(page).getByRole("alert").getByText("We could not find out").waitFor();
}

test("another day chosen while saving is the day of the next row", async () => {
  const page = getPage();
  await openWithMika(page, "?day=2027-01-15");
  const answer = Promise.withResolvers<void>();
  const sent = await answerSaving(page, [
    async (route) => {
      await answer.promise;
      await route.fulfill({ status: 201, json: { ...route.request().postDataJSON(), version: 1 } });
    },
  ]);
  await fillEntry(page, "Fuel", "5");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector("form fieldset:disabled"));
  await button(page, "Previous day").click();
  await month(page, "14 January 2027").waitFor();
  answer.resolve();
  await message(page, "€5.00 saved").waitFor();
  await entryDate(page).getByText("14 Jan").waitFor();
  await fillEntry(page, "Bread", "3");
  await page.keyboard.press("Enter");
  await message(page, "€3.00 saved").waitFor();
  expect(sent.map(({ date }) => date)).toEqual(["2027-01-15", "2027-01-14"]);
}, 30_000);

test("after a lost answer the row is locked, and Try again sends exactly the same", async () => {
  const page = getPage();
  await openWithMika(page);
  const sent = await answerSaving(page, [lose, lose, refuse("too_many_requests", 429)]);
  await loseFuel(page);
  expect(await readOpenFields(page)).toBe(0);
  expect(await note(page).inputValue()).toBe("Fuel");
  expect(await entryButton(page, "Add this expense").count()).toBe(0);

  await entryButton(page, "Try again").click();
  await entryRow(page).getByText("Wait a minute, then try again").waitFor();
  expect(await readOpenFields(page)).toBe(0);
  await entryButton(page, "Try again").click();
  await message(page, "€5.00 saved").waitFor();
  expect(sent).toHaveLength(4);
  for (const again of sent) expect(again).toEqual(sent[0] ?? {});
  await waitForFocusOnCategory(page);
  expect(await note(page).inputValue()).toBe("");
  expect(await readOpenFields(page)).toBeGreaterThan(0);
}, 30_000);

test("Clear row after a lost answer says that it may be saved, and starts another expense", async () => {
  const page = getPage();
  await openWithMika(page);
  const sent = await answerSaving(page, [lose, lose]);
  await loseFuel(page);
  await page.waitForLoadState("networkidle");
  const loading = page.waitForRequest((request) => request.url().includes("/expenses?start="));
  await entryButton(page, "Clear row").click();
  await message(page, "This expense may have been saved").waitFor();
  await loading;
  await waitForFocusOnCategory(page);
  expect(await entryRow(page).getByRole("alert").count()).toBe(0);
  await fillEntry(page, "Fuel", "6");
  await page.keyboard.press("Enter");
  await message(page, "€6.00 saved").waitFor();
  expect(sent.at(-1)?.id).not.toBe(sent[0]?.id);
}, 30_000);

test("leaving the page with a locked row says that it may be saved", async () => {
  const page = getPage();
  await openWithMika(page);
  await answerSaving(page, [lose, lose]);
  await loseFuel(page);
  await chooseInProfile(page, "People");
  await page.waitForURL(`**${PEOPLE_PATH}`);
  await message(page, "This expense may have been saved").waitFor();
}, 30_000);

test("while saving nothing can be changed, a refusal unlocks, and the focus is left alone", async () => {
  const page = getPage();
  await openWithMika(page);
  const answers = [Promise.withResolvers<void>(), Promise.withResolvers<void>()];
  const sent = await answerSaving(page, [
    async (route) => {
      await answers[0]?.promise;
      await refuse("category_not_found", 404)(route);
    },
    async (route) => {
      await answers[1]?.promise;
      await route.fulfill({ status: 201, json: { ...route.request().postDataJSON(), version: 1 } });
    },
  ]);
  await fillEntry(page, "Fuel", "5");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector("form fieldset:disabled"));
  expect(await readOpenFields(page)).toBe(0);
  expect(await hasFocus(entryButton(page, "Add this expense"))).toBe(true);
  await page.keyboard.press("Enter");
  answers[0]?.resolve();
  await entryRow(page).getByText("This category does not exist any more.").waitFor();
  expect(await readOpenFields(page)).toBeGreaterThan(0);
  expect(sent).toHaveLength(1);

  await chooseInEntry(page, "Category", "Groceries");
  await entryButton(page, "Add this expense").click();
  await page.waitForFunction(() => document.querySelector("form fieldset:disabled"));
  const search = page.getByRole("searchbox", { name: "Search expenses" });
  await search.fill("bread");
  answers[1]?.resolve();
  await message(page, "€5.00 saved").getByText("Hidden by your filters or search").waitFor();
  expect(await note(page).inputValue()).toBe("");
  expect(await hasFocus(search)).toBe(true);
}, 30_000);
