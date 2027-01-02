import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { createHome, register } from "./joining-steps.ts";
import { openApp } from "./open-app.ts";
import { button, field } from "./sign-in-page.ts";

// Adding with the real API and the real database.
const getPage = openApp();

const form = (page: Page) => page.getByRole("dialog", { name: "Add expense" });
const readRows = (page: Page) => page.getByRole("main").getByRole("listitem").allInnerTexts();
const waitForTotal = (page: Page, total: string) =>
  page.locator("main [aria-live]").getByText(total, { exact: true }).waitFor();

async function add(page: Page, amount: string, category: string, isRefund = false) {
  await button(page, "Add expense").first().click();
  await field(page, "Amount").fill(amount);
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
  expect(await readRows(page)).toEqual(["Shopping\nAlex\n-€20.50", "Shopping\nAlex\n€60.00"]);

  await button(page, "Undo").click();
  await waitForTotal(page, "€60.00");
  await page.getByRole("listitem").filter({ hasText: "-€20.50 removed" }).waitFor();
  expect(await readRows(page)).toEqual(["Shopping\nAlex\n€60.00"]);

  // The category used most is now the first one.
  await button(page, "Add expense").click();
  const categories = form(page).getByRole("group", { name: "Category" }).getByRole("button");
  await categories.first().waitFor();
  expect((await categories.allInnerTexts())[0]).toBe("Shopping");
}, 30_000);

test("when the answer is lost, the expense is saved once, and a correction replaces it", async () => {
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
  await field(page, "Amount").fill("5");
  await form(page).getByRole("button", { name: "Car", exact: true }).click();
  const save = form(page).getByRole("button", { name: "Save", exact: true });
  await save.click();
  await form(page).getByRole("alert").waitFor();
  await page.evaluate(() => window.dispatchEvent(new Event("answers-arrive")));

  await field(page, "Amount").fill("6");
  await save.click();
  await form(page).getByText("Your first try was saved after all").waitFor();
  await form(page).getByRole("button", { name: "Save mine" }).click();
  await form(page).waitFor({ state: "detached" });
  await waitForTotal(page, "€6.00");
  expect(await readRows(page)).toEqual(["Car\nAlex\n€6.00"]);

  await button(page, "Undo").click();
  await page.getByText("No expenses in").waitFor();
}, 30_000);
