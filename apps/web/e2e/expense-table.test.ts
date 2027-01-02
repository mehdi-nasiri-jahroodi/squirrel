import { AxeBuilder } from "@axe-core/playwright";
import { MAX_DESCRIPTION_LENGTH } from "@squirrel/schemas";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import {
  chooseInEntry,
  entryButton,
  entryChoice,
  entryRow,
  fillEntry,
  inEntry,
} from "./expense-entry-page.ts";
import { answerSaving, editForm, inEditForm, lose } from "./expense-form-page.ts";
import {
  EXPENSES,
  LIST_WIDTH,
  month,
  OAK,
  openers,
  openExpenses,
  readRows,
  SAM,
} from "./expenses-page.ts";
import { openApp } from "./open-app.ts";
import { button } from "./sign-in-page.ts";
import { buildExpense } from "./signed-in-as.ts";

// The expenses as a table, in a window of 1024 px or more.
const getPage = openApp();
const NOW = "2027-01-16T12:00Z";
const table = (page: Page) => page.getByRole("table", { name: "Expenses" });

test("each value has its own column, and the category names the row", async () => {
  const page = getPage();
  await openExpenses(page, NOW, {
    expenses: [...EXPENSES, buildExpense(OAK, { date: "2027-01-02", forWhom: SAM.id })],
  });
  expect(await table(page).getByRole("columnheader").allInnerTexts()).toEqual([
    "Date",
    "Category",
    "Shop or note",
    "Paid by",
    "For whom",
    "Amount",
  ]);
  const readCells = (row: string) =>
    table(page).getByRole("row").filter({ hasText: row }).locator("td, th").allInnerTexts();
  expect(await readCells("€34.20")).toEqual([
    "Today",
    "Groceries",
    "Supermarket",
    "Sam",
    "Everyone",
    "€34.20",
  ]);
  expect(await readCells("€12.00")).toEqual([
    "Today",
    "Dining out",
    "",
    "Alex in Oak Street",
    "Everyone",
    "€12.00",
  ]);
  expect((await readCells("-€25.00"))[0]).toBe("15 Jan");
  expect((await readCells("€900.00"))[4]).toBe("Sam");
  expect(await table(page).getByRole("rowheader").allInnerTexts()).toEqual([
    "Groceries",
    "Dining out",
    "Shopping",
    "Rent",
  ]);
});

test("a click anywhere in a row opens it, and so does the keyboard, which then returns to it", async () => {
  const page = getPage();
  await openExpenses(page, NOW);
  await table(page).getByText("Supermarket").click();
  await editForm(page).waitFor();
  expect(await editForm(page).getByLabel("Shop or note").inputValue()).toBe("Supermarket");
  await inEditForm(page, "Close").click();
  await editForm(page).waitFor({ state: "detached" });

  const shopping = table(page).getByRole("button", { name: "Shopping" });
  await shopping.focus();
  await page.keyboard.press("Enter");
  await editForm(page).waitFor();
  expect(await editForm(page).count()).toBe(1);
  expect(await editForm(page).getByLabel("Shop or note").inputValue()).toBe("Returned shoes");
  await page.keyboard.press("Escape");
  await editForm(page).waitFor({ state: "detached" });
  // Radix gives the focus back a moment after the dialog is gone.
  await page.waitForFunction(() => document.activeElement?.textContent === "Shopping");
  // Several rows can have the same category, so a screen reader hears the rest as well.
  const description = await shopping.evaluate(
    (node) => document.getElementById(node.getAttribute("aria-describedby") ?? "")?.textContent,
  );
  expect(description).toContain("Returned shoes");
  expect(description).toContain("-€25.00");
}, 30_000);

test("the table is there from 1024 px, and the list below", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 1023, height: 740 });
  await openExpenses(page, NOW);
  expect(await table(page).count()).toBe(0);
  expect(await page.getByRole("main").getByRole("listitem").count()).toBe(3);
  await page.setViewportSize({ width: 1024, height: 740 });
  await table(page).waitFor();
  expect(await page.getByRole("main").getByRole("listitem").count()).toBe(0);
  expect(await readRows(page)).toHaveLength(3);
  await page.setViewportSize(LIST_WIDTH);
  await table(page).waitFor({ state: "detached" });
});

test("the first row stays in an empty month, when nothing is found, and when loading fails", async () => {
  const page = getPage();
  await openExpenses(page, NOW);
  await page.getByRole("searchbox", { name: "Search expenses" }).fill("pizza");
  await page.getByText("No expenses found").waitFor();
  expect(await entryRow(page).isVisible()).toBe(true);
  await button(page, "Clear search").click();

  await page.route("**/expenses?*", (route) => route.fulfill({ json: { expenses: [] } }));
  await button(page, "Previous month").click();
  await page.getByText("No expenses in December").waitFor();
  expect(await entryRow(page).isVisible()).toBe(true);
  // The row offers it, and the button at the top of the page.
  expect(await button(page, "Add expense").count()).toBe(1);

  await page.route("**/expenses?*", (route) =>
    route.fulfill({ status: 429, json: { code: "too_many_requests", requestId: "a1b2" } }),
  );
  await button(page, "Previous month").click();
  await page.getByText("The expenses could not be loaded.").waitFor();
  expect(await entryRow(page).isVisible()).toBe(true);
}, 30_000);

test("only Add expense at the top looks like the main button", async () => {
  const page = getPage();
  await openExpenses(page, NOW);
  const readFill = (name: string) =>
    button(page, name).evaluate((node) => getComputedStyle(node).backgroundColor);
  const main = await readFill("Add expense");
  expect(await readFill("Add this expense")).not.toBe(main);
  await answerSaving(page, [lose, lose]);
  await fillEntry(page, "Fuel", "5");
  await page.keyboard.press("Enter");
  await entryButton(page, "Try again").waitFor();
  expect(await readFill("Try again")).not.toBe(main);
}, 30_000);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake in the table in $colorScheme, $direction, and long words fit",
  async ({ colorScheme, direction }) => {
    const page = getPage();
    await page.emulateMedia({ colorScheme });
    const long = { ...SAM, displayName: "Maximilianevonundzuderlangenstrasse".repeat(2) };
    const expense = { paidBy: long.id, forWhom: long.id, amountMinor: 99_999_999_999 };
    await openExpenses(page, NOW, {
      others: [long],
      expenses: [
        buildExpense(OAK, { ...expense, description: "x".repeat(MAX_DESCRIPTION_LENGTH) }),
        buildExpense(OAK, { ...expense, description: "Bread and cheese ".repeat(11) }),
      ],
    });
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
      // Radix takes the direction from its provider, which a test of the app cannot reach.
      for (const field of document.querySelectorAll("[role=combobox]"))
        field.setAttribute("dir", dir);
    }, direction);
    const check = async () => {
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 740 });
        // The table itself could scroll sideways without making the page wider.
        const widest = table(page).locator("xpath=..");
        expect(await widest.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
        const cells = await table(page)
          .locator("tbody tr:has(th) > *")
          .evaluateAll((all) => all.filter((cell) => cell.scrollWidth > cell.clientWidth).length);
        expect(cells).toBe(0);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      }
    };
    await check();
    await entryButton(page, "Add this expense").click();
    await entryRow(page).getByText("This is needed.").first().waitFor();
    await check();

    await chooseInEntry(page, "Paid by", long.displayName);
    // The name ends before the arrow.
    const readBox = async (part: string) =>
      (await entryChoice(page, "Paid by")
        .locator("xpath=..")
        .locator(part)
        .last()
        .boundingBox()) ?? { x: Number.NaN, width: Number.NaN };
    const [name, arrow] = [await readBox("button > span"), await readBox("svg")];
    if (direction === "ltr") expect(name.x + name.width).toBeLessThanOrEqual(arrow.x);
    else expect(name.x).toBeGreaterThanOrEqual(arrow.x + arrow.width);

    await inEntry(page, "Amount").fill("-5");
    await entryRow(page).getByText("For money back").waitFor();
    await check();
    await answerSaving(page, [lose, lose]);
    await fillEntry(page, "y".repeat(MAX_DESCRIPTION_LENGTH), "999999999.99", "Subscriptions");
    await page.keyboard.press("Enter");
    await entryButton(page, "Try again").waitFor();
    await check();
  },
  60_000,
);

test("with one day on screen, the table shows only its rows", async () => {
  const page = getPage();
  await openExpenses(page, NOW, {}, "?day=2027-01-15");
  await month(page, "15 January 2027").waitFor();
  expect(await readRows(page)).toHaveLength(1);
  await openers(page).first().click();
  await editForm(page).waitFor();
});
