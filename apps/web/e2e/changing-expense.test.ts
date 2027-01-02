import { expect, test } from "bun:test";
import type { Page } from "playwright";
import {
  inDialog,
  amount,
  answerExisting,
  answerSaving,
  editForm,
  inEditForm,
  lose,
  LUNCH,
  message,
  openLunch,
  PHONE,
  refuse,
  SAM,
} from "./expense-form-page.ts";
import { openers } from "./expenses-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";

// Changing an expense, with invented answers. Deleting is in deleting-expense.test.ts, and the real
// API in two-people.test.ts.
const getPage = openApp();

const { id: _id, ...CONTENT } = LUNCH;
const BY_SAM = {
  ...LUNCH,
  amountMinor: 3800,
  categoryId: "groceries",
  paidBy: SAM.id,
  version: 5,
};
const conflict = (current: object) => refuse("edit_conflict", 409, current);
const CHANGED = "This expense was changed while you were editing.";
// Each side with its values, such as ["Saved now", "Amount", "€38.00"].
const readSides = async (page: Page) =>
  (await editForm(page).locator("dl").locator("..").allInnerTexts()).map((side) =>
    side.split(/\n+/),
  );
const countOpenControls = (page: Page) =>
  editForm(page).locator("form :is(input, button, textarea):enabled").count();

test("a tap on a row opens it with its values, and saving sends the whole form with its version", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openLunch(getPage());
  const sent = await answerExisting(page);
  expect(await amount(page).inputValue()).toBe("34.20");
  // A phone must not cover the filled form with its keyboard.
  expect(await hasFocus(amount(page))).toBe(false);
  expect(await inEditForm(page, "Dining out").getAttribute("aria-pressed")).toBe("true");
  expect(await inDialog(page, "Shop or note").inputValue()).toBe("Lunch");
  await editForm(page).getByLabel("Date").getByText("15").waitFor();

  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await message(page, "€12.00 saved").waitFor();
  await editForm(page).waitFor({ state: "detached" });
  expect(sent).toEqual([{ action: "PUT", content: { ...CONTENT, amountMinor: 1200 } }]);
}, 30_000);

test("with only the keyboard, a row is opened and saved, and the focus returns to it", async () => {
  const page = await openLunch(getPage());
  await answerExisting(page);
  await page.keyboard.press("Escape");
  await editForm(page).waitFor({ state: "detached" });
  const row = openers(page).first();
  await row.focus();
  await page.keyboard.press("Enter");
  await amount(page).fill("12");
  await page.keyboard.press("Enter");
  await message(page, "€12.00 saved").waitFor();
  await editForm(page).waitFor({ state: "detached" });
  expect(await hasFocus(row)).toBe(true);
}, 30_000);

test("saving without a change closes the form and sends nothing", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page);
  await inEditForm(page, "Save").click();
  await editForm(page).waitFor({ state: "detached" });
  expect(sent).toEqual([]);
}, 30_000);

test("an old expense keeps a category and a person that the home does not list any more", async () => {
  const old = { ...LUNCH, categoryId: "old-category", paidBy: "old-person", forWhom: "old-person" };
  const page = await openLunch(getPage(), { expenses: [old] });
  const sent = await answerExisting(page);
  expect(await inEditForm(page, "Not listed").getAttribute("aria-pressed")).toBe("true");
  await editForm(page).getByLabel("Paid by").getByText("Not listed").waitFor();
  await inDialog(page, "Shop or note").fill("Dinner");
  await inEditForm(page, "Save").click();
  await message(page, "€34.20 saved").waitFor();
  const { id: _oldId, ...content } = old;
  expect(sent).toEqual([{ action: "PUT", content: { ...content, description: "Dinner" } }]);
}, 30_000);

test("when someone else was faster, both versions are shown, and mine is saved on top of theirs", async () => {
  const page = await openLunch(getPage());
  const third = { ...BY_SAM, amountMinor: 4000, version: 6 };
  const sent = await answerExisting(page, [conflict(BY_SAM), conflict(third)]);
  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await editForm(page).getByRole("alert").getByText(CHANGED).waitFor();
  expect(await hasFocus(editForm(page).getByRole("alert"))).toBe(true);
  // Only what differs: both notes and days are the same.
  const mine = ["Your change", "Amount", "€12.00", "Category", "Dining out", "Paid by"];
  expect(await readSides(page)).toEqual([
    ["Saved now", "Amount", "€38.00", "Category", "Groceries", "Paid by", "Sam"],
    [...mine, "Alex in Oak Street"],
  ]);

  // A third change is noticed too.
  await inEditForm(page, "Save my change").click();
  await editForm(page).getByText("€40.00").waitFor();
  await inEditForm(page, "Save my change").click();
  await message(page, "€12.00 saved").waitFor();
  await editForm(page).waitFor({ state: "detached" });
  const change = { ...CONTENT, amountMinor: 1200 };
  expect(sent.map(({ content }) => content)).toEqual([
    change,
    { ...change, version: 5 },
    { ...change, version: 6 },
  ]);
}, 30_000);

test("Keep what is saved sends nothing more", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page, [conflict(BY_SAM)]);
  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await inEditForm(page, "Keep what is saved").click();
  await editForm(page).waitFor({ state: "detached" });
  expect(sent).toHaveLength(1);
  expect(await page.getByRole("listitem").filter({ hasText: "saved" }).count()).toBe(0);
}, 30_000);

test("after a refused Save my change, what was typed is still there and can be corrected", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page, [conflict(BY_SAM), refuse("category_not_found", 404)]);
  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await inEditForm(page, "Save my change").click();
  await editForm(page).getByText("This category does not exist any more.").waitFor();
  expect(await amount(page).inputValue()).toBe("12");
  await inEditForm(page, "Car").click();
  await inEditForm(page, "Save").click();
  await message(page, "€12.00 saved").waitFor();
  expect(sent.at(-1)?.content).toMatchObject({ amountMinor: 1200, categoryId: "car", version: 5 });
}, 30_000);

test("when someone else deleted it, the form says so and can only be closed", async () => {
  const page = await openLunch(getPage());
  await answerExisting(page, [refuse("expense_deleted", 410)]);
  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await editForm(page).getByText("This expense was deleted while you were editing.").waitFor();
  const buttons = editForm(page).getByRole("button");
  // The cross and the button at the end.
  expect(await buttons.evaluateAll((all) => all.map((one) => one.textContent))).toEqual([
    "",
    "Close",
  ]);
  await inEditForm(page, "Close").last().click();
  await editForm(page).waitFor({ state: "detached" });
}, 30_000);

test("after a lost answer, the form is locked, and Try again sends exactly the same", async () => {
  const page = await openLunch(getPage());
  const tooMany = refuse("too_many_requests", 429);
  const sent = await answerExisting(page, [lose, lose, tooMany]);
  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await editForm(page).getByText("whether your change was saved. Try again").waitFor();
  expect(await countOpenControls(page)).toBe(0);
  expect(await inEditForm(page, "Save").count()).toBe(0);

  await inEditForm(page, "Try again").click();
  await editForm(page).getByText("Wait a minute, then try again.").waitFor();
  expect(await countOpenControls(page)).toBe(0);
  await inEditForm(page, "Try again").click();
  await message(page, "€12.00 saved").waitFor();
  await editForm(page).waitFor({ state: "detached" });
  const change = { action: "PUT", content: { ...CONTENT, amountMinor: 1200 } };
  expect(sent).toEqual([change, change, change, change]);
}, 30_000);

test("closing after a lost answer says that the change may have been saved", async () => {
  const page = await openLunch(getPage());
  await answerExisting(page, [lose, lose]);
  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await editForm(page).getByText("We could not find out").waitFor();
  await page.waitForLoadState("networkidle");
  const loading = page.waitForRequest("**/expenses?start=*");
  await inEditForm(page, "Close").last().click();
  await message(page, "Your change may have been saved").waitFor();
  await loading;
}, 30_000);

test.each([
  { answer: lose, text: "Your change may have been saved" },
  { answer: refuse("invalid_input", 400), text: "Your change was not saved" },
  { answer: conflict(BY_SAM), text: "Your change is not in the list." },
  { answer: refuse("expense_deleted", 410), text: "This expense was deleted in the meantime." },
])(
  "when the form was closed while saving, a message says: $text",
  async ({ answer, text }) => {
    const page = await openLunch(getPage());
    const sending = Promise.withResolvers<void>();
    await answerExisting(page, [
      async (route) => {
        await sending.promise;
        await answer(route);
      },
      answer,
    ]);
    await amount(page).fill("12");
    await inEditForm(page, "Save").click();
    await page.waitForFunction(() => document.querySelector("form fieldset:disabled"));
    expect(await countOpenControls(page)).toBe(0);
    await inEditForm(page, "Close").click();
    await editForm(page).waitFor({ state: "detached" });
    sending.resolve();
    await message(page, text).waitFor();
  },
  30_000,
);

test("Add refund fills in a new entry for today, and the original stays", async () => {
  const page = await openLunch(getPage());
  const changes = await answerExisting(page);
  const sent = await answerSaving(page);
  await inEditForm(page, "Add refund").click();
  const refund = page.getByRole("dialog", { name: "Add refund" });
  await refund.waitFor();
  await editForm(page).waitFor({ state: "detached" });
  expect(await refund.getByRole("switch", { name: "Refund" }).isChecked()).toBe(true);
  expect(await refund.getByRole("button", { name: "Save and add another" }).count()).toBe(0);
  await amount(page).fill("10");
  await refund.getByRole("button", { name: "Save", exact: true }).click();
  await message(page, "-€10.00 saved").waitFor();
  await refund.waitFor({ state: "detached" });

  const { id, version: _version, ...content } = LUNCH;
  const today = "2027-01-16";
  expect(sent).toEqual([{ ...content, id: expect.any(String), amountMinor: -1000, date: today }]);
  expect(sent[0]?.id).not.toBe(id);
  expect(changes).toEqual([]);
  expect(await button(page, "Undo").count()).toBe(1);
}, 30_000);

test("Add refund waits while something typed is not saved", async () => {
  const page = await openLunch(getPage());
  const refund = inEditForm(page, "Add refund");
  await amount(page).fill("12");
  expect(await refund.isDisabled()).toBe(true);
  await amount(page).fill("34.20");
  expect(await refund.isDisabled()).toBe(false);
}, 30_000);

test("the back button closes a refund that was opened from an expense, and stays on the page", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openLunch(getPage());
  await page.waitForFunction(() => window.history.state?.overlayDepth === 1);
  await inEditForm(page, "Add refund").click();
  await page.getByRole("dialog", { name: "Add refund" }).waitFor();
  await page.goBack();
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.getByRole("main").getByRole("button", { name: "Lunch" }).waitFor();
}, 30_000);

test("a refund opens as one, and offers no refund of its own", async () => {
  const page = await openLunch(getPage(), { expenses: [{ ...LUNCH, amountMinor: -2500 }] });
  expect(await amount(page).inputValue()).toBe("25.00");
  expect(await editForm(page).getByRole("switch", { name: "Refund" }).isChecked()).toBe(true);
  expect(await inEditForm(page, "Add refund").count()).toBe(0);
  expect(await inEditForm(page, "Delete").count()).toBe(1);
}, 30_000);
