import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { amount, editForm, inEditForm, inForm, message } from "./expense-form-page.ts";
import { readCells } from "./expenses-page.ts";
import { homePage } from "./home-page.ts";
import { createHome, heading, inviteSam, register } from "./joining-steps.ts";
import { openApp, openSecondBrowser } from "./open-app.ts";
import { button } from "./sign-in-page.ts";

// Two adults with the same expense, in two browsers and with the real API.
const getPage = openApp();

const row = (page: Page, text: string) =>
  page.getByRole("main").getByRole("row").filter({ hasText: text });

async function openRow(page: Page, text: string) {
  await row(page, text).click();
  await editForm(page).waitFor();
}

test("of two people with the same expense, the second is told, whatever the first one did", async () => {
  const alex = getPage();
  await alex.goto("/register");
  await register(alex, "alex@example.com");
  await createHome(alex, "Oak Street");
  const link = await inviteSam(alex);
  const sam = await openSecondBrowser(alex);
  await sam.goto(link);
  await heading(sam, "Alex invited you to Oak Street").waitFor();
  await button(sam, "Create an account with email").click();
  await register(sam, "sam@example.com");
  await button(sam, "Join Oak Street").click();
  await homePage(sam, "Oak Street").waitFor();

  await alex.keyboard.press("Escape");
  await alex.getByRole("link", { name: "Expenses" }).click();
  await button(alex, "Add expense").first().click();
  await amount(alex).fill("34.20");
  await inForm(alex, "Groceries").click();
  await inForm(alex, "Save").click();
  await row(alex, "€34.20").waitFor();
  await sam.reload();

  // Both change it.
  await openRow(alex, "€34.20");
  await openRow(sam, "€34.20");
  await amount(sam).fill("38");
  await inEditForm(sam, "Save").click();
  await message(sam, "€38.00 saved").waitFor();
  await amount(alex).fill("35");
  await inEditForm(alex, "Save").click();
  await editForm(alex).getByText("This expense was changed while you were editing.").waitFor();
  await editForm(alex).getByText("€38.00").waitFor();
  await editForm(alex).getByText("€35.00").waitFor();
  await inEditForm(alex, "Save my change").click();
  await message(alex, "€35.00 saved").waitFor();
  await row(alex, "€35.00").waitFor();

  // One deletes what the other has open, and then takes it back.
  await sam.reload();
  await openRow(sam, "€35.00");
  await openRow(alex, "€35.00");
  await inEditForm(alex, "Delete").click();
  await message(alex, "€35.00 deleted").waitFor();
  await alex.getByText("No expenses in").waitFor();
  await amount(sam).fill("40");
  await inEditForm(sam, "Save").click();
  await editForm(sam).getByText("This expense was deleted while you were editing.").waitFor();
  await inEditForm(sam, "Close").last().click();
  await sam.getByText("No expenses in").waitFor();

  await button(alex, "Undo").click();
  await message(alex, "€35.00 is back").waitFor();
  await row(alex, "€35.00").waitFor();
  expect(await readCells(alex)).toEqual([["Today", "Groceries", "", "Alex", "Everyone", "€35.00"]]);
}, 60_000);

test("a lost answer to deleting is cleared up, and a refund lowers the total", async () => {
  const page = getPage();
  await page.goto("/register");
  await register(page, "robin@example.com");
  await createHome(page, "Beach house");
  await button(page, "Add expense").first().click();
  await amount(page).fill("60");
  await inForm(page, "Shopping").click();
  await inForm(page, "Save").click();
  await openRow(page, "€60.00");
  await inEditForm(page, "Add refund").click();
  const refund = page.getByRole("dialog", { name: "Add refund" });
  await amount(page).fill("20");
  await refund.getByRole("button", { name: "Save", exact: true }).click();
  const total = page.locator("main [aria-live]");
  await total.getByText("€40.00").waitFor();
  expect(await readCells(page)).toEqual([
    ["Today", "Shopping", "", "Alex", "Everyone", "-€20.00"],
    ["Today", "Shopping", "", "Alex", "Everyone", "€60.00"],
  ]);

  // It is deleted, but the answer never arrives.
  await page.evaluate(() => {
    const send = window.fetch;
    const loseAnswer = async (...request: Parameters<typeof fetch>) => {
      const answer = await send(...request);
      if (request[1]?.method !== "DELETE") return answer;
      window.fetch = send;
      throw new TypeError("Failed to fetch");
    };
    window.fetch = Object.assign(loseAnswer, send);
  });
  await openRow(page, "€60.00");
  await inEditForm(page, "Delete").click();
  await editForm(page).getByText("We could not find out").waitFor();
  await inEditForm(page, "Try again").click();
  await message(page, "€60.00 deleted").waitFor();
  await total.getByText("-€20.00").waitFor();
  await button(page, "Undo").click();
  await total.getByText("€40.00").waitFor();
}, 60_000);
