import { expect, test } from "bun:test";
import { answerExisting, answerSaving } from "./expense-form-page.ts";
import { EXPENSES, month, OAK, openExpenses, PATH, SAM } from "./expenses-page.ts";
import { homePage } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import { button, field } from "./sign-in-page.ts";
import { signInAs } from "./signed-in-as.ts";

// Messages about an expense that the list on screen does not show.
const getPage = openApp();
const NOW = "2027-01-16T12:00Z";

test("a message names the day of an expense that the day on screen does not show", async () => {
  const page = getPage();
  await openExpenses(page, NOW, {}, "?day=2027-01-15");
  await month(page, "15 January 2027").waitFor();
  await answerSaving(page);
  const message = (text: string) => page.getByRole("listitem").filter({ hasText: text });
  const add = async (amount: string, day?: string) => {
    await button(page, "Add expense").first().click();
    await field(page, "Amount").fill(amount);
    await button(page, "Groceries").click();
    if (day) {
      await page.getByRole("dialog").getByLabel("Date").click();
      await button(page, day).click();
    }
    await button(page, "Save").click();
    await message(`€${amount} saved`).waitFor();
    return message(`€${amount} saved`).innerText();
  };
  expect(await add("1.00")).toContain("On 16 Jan");
  expect(await add("2.00", "Friday 15 January")).not.toContain("On ");
  await month(page, "15 January 2027").waitFor();
}, 30_000);

test("a restored expense says where it is when another month is open by then", async () => {
  const page = getPage();
  await openExpenses(page, NOW, { expenses: EXPENSES.slice(0, 1) });
  await answerExisting(page);
  const message = (text: string) => page.getByRole("listitem").filter({ hasText: text });
  const removeFirst = async () => {
    await page.getByRole("main").getByRole("listitem").first().getByRole("button").click();
    await button(page, "Delete").click();
    await message("€34.20 deleted").waitFor();
  };
  await removeFirst();
  await button(page, "Undo").click();
  await message("€34.20 is back").waitFor();
  expect(await message("€34.20 is back").innerText()).not.toContain("On ");

  await removeFirst();
  // Another form takes the place of the one that wrote the message.
  await button(page, "Add expense").first().click();
  await field(page, "Amount").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await button(page, "Previous month").click();
  await month(page, "December 2026").waitFor();
  await button(page, "Undo").click();
  await message("€34.20 is back").getByText("On 16 Jan").waitFor();
}, 30_000);

test("a message says when the filters hide a new expense, also together with another day", async () => {
  const page = getPage();
  await openExpenses(page, NOW);
  await answerSaving(page);
  const message = (text: string) => page.getByRole("listitem").filter({ hasText: text });
  const add = async (amount: string, category: string) => {
    await button(page, "Add expense").first().click();
    await field(page, "Amount").fill(amount);
    await page.getByRole("dialog").getByRole("button", { name: category, exact: true }).click();
    await button(page, "Save").click();
    await message(`€${amount} saved`).waitFor();
    return message(`€${amount} saved`).innerText();
  };
  await button(page, "Category").click();
  await page.getByRole("menuitemcheckbox", { name: "Groceries" }).click();
  expect(await add("1.00", "Car")).toContain("Hidden by your filters or search");
  expect(await add("2.00", "Groceries")).not.toContain("Hidden");

  await button(page, "Previous month").click();
  await month(page, "December 2026").waitFor();
  expect(await add("3.00", "Car")).toContain("On 16 Jan, hidden by your filters or search");
}, 30_000);

test("a restored expense says when a search hides it that was typed since", async () => {
  const page = getPage();
  await openExpenses(page, NOW, { expenses: EXPENSES.slice(0, 1) });
  await answerExisting(page);
  const message = (text: string) => page.getByRole("listitem").filter({ hasText: text });
  await page.getByRole("main").getByRole("listitem").first().getByRole("button").click();
  await button(page, "Delete").click();
  await message("€34.20 deleted").waitFor();
  await page.getByRole("searchbox", { name: "Search expenses" }).fill("pizza");
  await button(page, "Undo").click();
  await message("€34.20 is back").getByText("Hidden by your filters or search").waitFor();
}, 30_000);

test("in another home, a message does not blame the filters of the home before", async () => {
  const page = getPage();
  await page.clock.setFixedTime(new Date(NOW));
  await signInAs(page, "Alex", [
    { name: OAK, others: [SAM], expenses: EXPENSES },
    { name: "Beach" },
  ]);
  await page.goto(PATH);
  await answerExisting(page);
  const message = (text: string) => page.getByRole("listitem").filter({ hasText: text });
  await page.getByRole("main").getByRole("listitem").first().getByRole("button").click();
  await button(page, "Delete").click();
  await message("€34.20 deleted").waitFor();
  await page.getByRole("searchbox", { name: "Search expenses" }).fill("pizza");
  await button(page, OAK).click();
  await page.getByRole("dialog").getByRole("button", { name: "Beach" }).click();
  await homePage(page, "Beach").waitFor();
  await button(page, "Undo").click();
  await message("€34.20 is back").waitFor();
  expect(await message("€34.20 is back").innerText()).not.toContain("Hidden");
}, 30_000);
