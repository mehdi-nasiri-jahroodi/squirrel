import { expect, test } from "bun:test";
import type { Page } from "playwright";
import {
  chooseInEntry,
  entryButton,
  entryChoice,
  entryDate,
  entryRow,
  fillEntry,
  inEntry,
  waitForFocusOnCategory,
} from "./expense-entry-page.ts";
import { amount, answerSaving, message } from "./expense-form-page.ts";
import { LIST_WIDTH, month, OAK, openExpenses, SAM, waitForExpenses } from "./expenses-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";
import { homeId, signInAs } from "./signed-in-as.ts";

// Adding in the first row of the table, without the form.
const getPage = openApp();
const NOW = "2027-01-16T12:00Z";
const MIKA = { id: "mika", displayName: "Mika", type: "child" } as const;
const ME = "me-oak-street";

const openWithMika = (page: Page, search = "", now = NOW) =>
  openExpenses(page, now, { others: [SAM, MIKA] }, search);
const note = (page: Page) => inEntry(page, "Shop or note");

test("several expenses are added in a row with only the keyboard", async () => {
  const page = getPage();
  await openWithMika(page);
  const sent = await answerSaving(page);
  await entryChoice(page, "Category").focus();
  for (const { text, category, typed } of [
    { text: "Bread", category: "Groceries", typed: "3.20" },
    { text: "Fuel", category: "Car", typed: "60" },
  ]) {
    await page.keyboard.type(category.slice(0, 3), { delay: 50 });
    await entryChoice(page, "Category").getByText(category).waitFor();
    await page.keyboard.press("Tab");
    await page.keyboard.type(text);
    for (let step = 0; step < 3; step += 1) await page.keyboard.press("Tab");
    await page.keyboard.type(typed);
    await page.keyboard.press("Enter");
    await message(page, "saved").waitFor();
    await waitForFocusOnCategory(page);
    expect(await note(page).inputValue()).toBe("");
    expect(await inEntry(page, "Amount").inputValue()).toBe("");
    expect(await entryChoice(page, "Category").innerText()).toBe("Choose");
    // Radix adds letters that follow within a second to the ones before.
    await page.waitForTimeout(1100);
  }
  const same = { date: "2027-01-16", paidBy: ME, forWhom: null, currency: "EUR" };
  expect(sent).toMatchObject([
    { ...same, description: "Bread", categoryId: "groceries", amountMinor: 320 },
    { ...same, description: "Fuel", categoryId: "car", amountMinor: 6000 },
  ]);
  expect(sent[0]?.id).not.toBe(sent[1]?.id);
}, 30_000);

test("the date is today on this device, also when it is another day at home", async () => {
  const page = getPage();
  // 01:30 on 17 January in Tehran, where the browser is.
  await openWithMika(page, "", "2027-01-16T22:00Z");
  const sent = await answerSaving(page);
  expect(await entryDate(page).innerText()).toBe("Today");
  await fillEntry(page, "Fuel", "5");
  await entryButton(page, "Add this expense").click();
  await message(page, "€5.00 saved").waitFor();
  expect(sent[0]?.date).toBe("2027-01-17");
}, 30_000);

test("with one day on screen, an empty row has that day, and a filled one keeps its own", async () => {
  const page = getPage();
  await openWithMika(page, "?day=2027-01-15");
  const sent = await answerSaving(page);
  expect(await entryDate(page).innerText()).toBe("15 Jan");
  // Having been in a field is not the same as having typed something.
  await note(page).focus();
  await button(page, "Previous day").click();
  await month(page, "14 January 2027").waitFor();
  await entryDate(page).getByText("14 Jan").waitFor();

  await fillEntry(page, "Fuel", "5");
  await button(page, "Previous day").click();
  await month(page, "13 January 2027").waitFor();
  expect(await entryDate(page).innerText()).toBe("14 Jan");
  await entryButton(page, "Add this expense").click();
  // The day on screen does not show it, so the message names its own.
  await message(page, "€5.00 saved").getByText("On 14 Jan").waitFor();
  expect(sent[0]?.date).toBe("2027-01-14");
  await entryDate(page).getByText("13 Jan").waitFor();
  await button(page, "Show all of January").click();
  await entryDate(page).getByText("Today").waitFor();
}, 30_000);

test("the categories keep their order while a row is in use", async () => {
  const page = getPage();
  await openWithMika(page);
  const readFirst = async () => {
    await entryChoice(page, "Category").click();
    const first = await page.getByRole("option").first().innerText();
    await page.keyboard.press("Escape");
    await page.getByRole("listbox").waitFor({ state: "detached" });
    return first;
  };
  expect(await readFirst()).toBe("Groceries");

  // The home loads again after every save, here one in the form. By now, Car is used most.
  await signInAs(page, "Alex", [{ name: OAK, others: [SAM, MIKA], recentUses: { car: 9 } }]);
  await answerSaving(page);
  await button(page, "Add expense").click();
  await amount(page).fill("5");
  await page.getByRole("dialog").getByRole("button", { name: "Car", exact: true }).click();
  const reloaded = page.waitForResponse(`**/api/households/${homeId(OAK)}`);
  await page.getByRole("dialog").getByRole("button", { name: "Save", exact: true }).click();
  await reloaded;
  await page.getByRole("dialog").waitFor({ state: "detached" });
  // The next form has the new order, so it has arrived.
  await button(page, "Add expense").click();
  const first = page.getByRole("dialog").getByRole("group", { name: "Category" });
  await first.getByRole("button").first().getByText("Car").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  expect(await readFirst()).toBe("Groceries");
}, 30_000);

test("only adults can have paid, and it can be for everyone at home", async () => {
  const page = getPage();
  await openWithMika(page);
  const sent = await answerSaving(page);
  await entryChoice(page, "Paid by").click();
  expect(await page.getByRole("option").allInnerTexts()).toEqual(["Alex in Oak Street", "Sam"]);
  await page.keyboard.press("Escape");
  await entryChoice(page, "For whom").click();
  expect(await page.getByRole("option").allInnerTexts()).toEqual([
    "Everyone",
    "Alex in Oak Street",
    "Sam",
    "Mika",
  ]);
  await page.keyboard.press("Escape");
  await chooseInEntry(page, "Paid by", "Sam");
  await chooseInEntry(page, "For whom", "Mika");
  await entryDate(page).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sunday 10 January" }).click();
  await fillEntry(page, "", "5");
  await page.keyboard.press("Enter");
  await message(page, "€5.00 saved").waitFor();
  expect(sent).toMatchObject([
    { paidBy: SAM.id, forWhom: MIKA.id, date: "2027-01-10", description: null },
  ]);
}, 30_000);

test("without a category or an amount nothing is sent, and the focus goes to what is missing", async () => {
  const page = getPage();
  await openWithMika(page);
  const sent = await answerSaving(page);
  await note(page).fill("Fuel");
  await page.keyboard.press("Enter");
  await entryRow(page).getByText("This is needed.").nth(1).waitFor();
  expect(await hasFocus(entryChoice(page, "Category"))).toBe(true);
  await chooseInEntry(page, "Category", "Car");
  await page.keyboard.press("Tab");
  await inEntry(page, "Amount").fill("0");
  await page.keyboard.press("Enter");
  await entryRow(page).getByText("The amount cannot be zero.").waitFor();
  expect(sent).toHaveLength(0);
}, 30_000);

test("a digit too many does not appear, and the hint explains thousands", async () => {
  const page = getPage();
  await openWithMika(page);
  await inEntry(page, "Amount").focus();
  await page.keyboard.type("1.250");
  expect(await inEntry(page, "Amount").inputValue()).toBe("1.25");
  await entryRow(page).getByText("Write thousands without a separator").waitFor();
}, 30_000);

test("a pasted minus is refused as a whole, and the hint names a way that exists", async () => {
  const page = getPage();
  await openWithMika(page);
  const sent = await answerSaving(page);
  await chooseInEntry(page, "Category", "Shopping");
  await inEntry(page, "Amount").fill("-25");
  expect(await inEntry(page, "Amount").inputValue()).toBe("");
  await entryRow(page).getByText('For money back, use "Add expense".').waitFor();
  // The row has no such switch.
  expect(await entryRow(page).getByText("turn on Refund").count()).toBe(0);
  await page.keyboard.press("Enter");
  await entryRow(page).getByText("This is needed.").waitFor();
  expect(sent).toHaveLength(0);

  // Also beside an amount, which stays as it was.
  await inEntry(page, "Amount").fill("25");
  expect(await entryRow(page).getByText("For money back").count()).toBe(0);
  await inEntry(page, "Amount").fill("-25");
  expect(await inEntry(page, "Amount").inputValue()).toBe("25");
  await entryRow(page).getByText("For money back").waitFor();

  await button(page, "Add expense").click();
  await page.getByRole("dialog").getByRole("switch", { name: "Refund" }).waitFor();
}, 30_000);

test("what is typed stays in another month, and while that one loads", async () => {
  const page = getPage();
  await openWithMika(page);
  await fillEntry(page, "Fuel", "5");
  const loading = Promise.withResolvers<void>();
  await page.route("**/expenses?*", async (route) => {
    await loading.promise;
    await route.fulfill({ json: { expenses: [] } });
  });
  await button(page, "Previous month").click();
  await month(page, "December 2026").waitFor();
  expect(await note(page).inputValue()).toBe("Fuel");
  loading.resolve();
  await waitForExpenses(page);
  expect(await note(page).inputValue()).toBe("Fuel");
  expect(await inEntry(page, "Amount").inputValue()).toBe("5");
}, 30_000);

test("in a window that gets narrow, a filled row stays until it is saved, and an empty one goes", async () => {
  const page = getPage();
  await openWithMika(page);
  await answerSaving(page);
  await page.setViewportSize(LIST_WIDTH);
  await entryRow(page).waitFor({ state: "detached" });
  await page.setViewportSize({ width: 1280, height: 740 });

  await fillEntry(page, "Fuel", "5");
  await page.setViewportSize(LIST_WIDTH);
  await button(page, "Previous month").waitFor();
  expect(await note(page).inputValue()).toBe("Fuel");
  // Also while its text is replaced.
  await note(page).fill("");
  await inEntry(page, "Amount").fill("");
  await inEntry(page, "Amount").fill("6");
  await page.keyboard.press("Enter");
  await message(page, "€6.00 saved").waitFor();
  await entryRow(page).waitFor({ state: "detached" });
  await page.getByRole("main").getByRole("listitem").first().waitFor();
}, 30_000);
