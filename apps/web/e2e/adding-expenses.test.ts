import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { fillEntry } from "./expense-entry-page.ts";
import { inDialog } from "./expense-form-page.ts";
import { readCells } from "./expenses-page.ts";
import { createHome, register } from "./joining-steps.ts";
import { openApp } from "./open-app.ts";
import { button } from "./sign-in-page.ts";

// Adding with the real API and the real database.
const getPage = openApp();

const form = (page: Page) => page.getByRole("dialog", { name: "Add expense" });
const waitForTotal = (page: Page, total: string) =>
  page.locator("main [aria-live]").getByText(total, { exact: true }).waitFor();

async function add(page: Page, amount: string, category: string, isRefund = false) {
  await button(page, "Add expense").first().click();
  await inDialog(page, "Amount").fill(amount);
  await form(page).getByRole("button", { name: category, exact: true }).click();
  if (isRefund) await form(page).getByRole("switch", { name: "Refund" }).click();
  await form(page).getByRole("button", { name: "Save", exact: true }).click();
  await form(page).waitFor({ state: "detached" });
}

test("an expense is added, lowered by a refund, and undone", async () => {
  const page = getPage();
  await page.goto("/register");
  await register(page, "alex@example.com");
  await createHome(page, "Oak Street");

  await add(page, "60", "Shopping");
  await waitForTotal(page, "€60.00");
  await add(page, "20.50", "Shopping", true);
  await waitForTotal(page, "€39.50");
  expect(await readCells(page)).toEqual([
    ["Today", "Shopping", "", "Alex", "Everyone", "-€20.50"],
    ["Today", "Shopping", "", "Alex", "Everyone", "€60.00"],
  ]);

  await button(page, "Undo").click();
  await waitForTotal(page, "€60.00");
  await page.getByRole("listitem").filter({ hasText: "-€20.50 removed" }).waitFor();
  expect(await readCells(page)).toEqual([["Today", "Shopping", "", "Alex", "Everyone", "€60.00"]]);

  // The category used most is now the first one.
  await button(page, "Add expense").click();
  const categories = form(page).getByRole("group", { name: "Category" }).getByRole("button");
  await categories.first().waitFor();
  expect((await categories.allInnerTexts())[0]).toBe("Shopping");
}, 30_000);

test("when the answer is lost, Try again finds the saved expense, and it is there once", async () => {
  const page = getPage();
  await page.goto("/register");
  await register(page, "robin@example.com");
  await createHome(page, "Beach house");
  // Saved, but the answer never arrives.
  await page.evaluate(() => {
    const send = window.fetch;
    const loseAnswer = async (...request: Parameters<typeof fetch>) => {
      const answer = await send(...request);
      if (request[1]?.method === "POST") throw new TypeError("Failed to fetch");
      return answer;
    };
    window.fetch = Object.assign(loseAnswer, send);
    window.addEventListener("answers-arrive", () => {
      window.fetch = send;
    });
  });
  await button(page, "Add expense").first().click();
  await inDialog(page, "Amount").fill("5");
  await form(page).getByRole("button", { name: "Car", exact: true }).click();
  const save = form(page).getByRole("button", { name: "Save", exact: true });
  await save.click();
  await form(page).getByRole("alert").waitFor();
  await page.evaluate(() => window.dispatchEvent(new Event("answers-arrive")));

  await form(page).getByRole("button", { name: "Try again" }).click();
  await form(page).waitFor({ state: "detached" });
  await page.getByRole("listitem").filter({ hasText: "€5.00 saved" }).waitFor();
  await waitForTotal(page, "€5.00");
  expect(await readCells(page)).toEqual([["Today", "Car", "", "Alex", "Everyone", "€5.00"]]);

  await button(page, "Undo").click();
  await page.getByText("No expenses in").waitFor();
}, 30_000);

test("the first row of the table adds several expenses, and Undo takes the last one back", async () => {
  const page = getPage();
  await page.goto("/register");
  await register(page, "kim@example.com");
  await createHome(page, "Lake house");
  await page.getByText("No expenses in").waitFor();
  await fillEntry(page, "Fuel", "60");
  await page.keyboard.press("Enter");
  await waitForTotal(page, "€60.00");
  await fillEntry(page, "Bread", "3.20", "Groceries");
  await page.keyboard.press("Enter");
  await waitForTotal(page, "€63.20");
  expect(await readCells(page)).toEqual([
    ["Today", "Groceries", "Bread", "Alex", "Everyone", "€3.20"],
    ["Today", "Car", "Fuel", "Alex", "Everyone", "€60.00"],
  ]);
  await button(page, "Undo").click();
  await waitForTotal(page, "€60.00");
}, 30_000);
