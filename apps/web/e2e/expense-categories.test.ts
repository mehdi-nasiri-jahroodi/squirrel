import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { form, inForm, openForm, openOak, PHONE } from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";

// The four category buttons of the form for a new expense, and "More".
const getPage = openApp();

const readCategories = (page: Page) =>
  form(page).getByRole("group", { name: "Category" }).getByRole("button").allInnerTexts();

test("a new home shows four everyday categories, and later the ones used most", async () => {
  const page = await openOak(getPage());
  await openForm(page);
  expect(await readCategories(page)).toEqual([
    "Groceries",
    "Dining out",
    "Shopping",
    "Car",
    "More",
  ]);

  await openOak(getPage(), { recentUses: { pets: 5, car: 2, health: 1 } });
  await openForm(page);
  expect(await readCategories(page)).toEqual(["Pets", "Car", "Health", "Groceries", "More"]);
}, 30_000);

test("More shows all categories at once on a phone, and the chosen one gets its own button", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openOak(getPage());
  await openForm(page);
  await inForm(page, "More").click();
  const all = page.getByRole("dialog", { name: "Choose a category" });
  const options = all.getByRole("radio");
  expect(await options.count()).toBe(14);
  expect(
    await all
      .locator("div.overflow-y-auto")
      .evaluate((box) => box.scrollHeight <= box.clientHeight),
  ).toBe(true);

  await options.filter({ hasText: "Pets" }).click();
  await all.waitFor({ state: "detached" });
  expect(await readCategories(page)).toEqual([
    "Groceries",
    "Dining out",
    "Shopping",
    "Car",
    "Pets",
    "More",
  ]);
  expect(await inForm(page, "Pets").getAttribute("aria-pressed")).toBe("true");
  expect(await inForm(page, "More").getAttribute("aria-pressed")).toBeNull();
  await inForm(page, "Car").click();
  expect(await readCategories(page)).toEqual([
    "Groceries",
    "Dining out",
    "Shopping",
    "Car",
    "More",
  ]);
}, 30_000);

test("in a wide window, no name of a category is broken", async () => {
  const page = await openOak(getPage());
  await openForm(page);
  await inForm(page, "More").click();
  const option = page.getByRole("radio", { name: "Subscriptions" });
  const other = page.getByRole("radio", { name: "Gifts" });
  expect((await option.boundingBox())?.height).toBe((await other.boundingBox())?.height);
  const text = option.getByText("Subscriptions");
  expect(await text.evaluate((node) => node.getClientRects().length)).toBe(1);
  expect((await text.boundingBox())?.height).toBeLessThan(30);
}, 30_000);
