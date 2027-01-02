import { expect, test } from "bun:test";
import {
  amount,
  answerExisting,
  editForm,
  inEditForm,
  lose,
  LUNCH,
  message,
  openLunch,
  refuse,
} from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";

// Deleting an expense and bringing it back, with invented answers.
const getPage = openApp();

const BY_SAM = { ...LUNCH, amountMinor: 3800, version: 5 };
const conflict = (current: object) => refuse("edit_conflict", 409, current);
const gone = refuse("expense_deleted", 410);

test("Delete asks nothing, and Undo brings the expense back", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page);
  // Something typed wrongly does not stop it.
  await amount(page).fill("");
  await inEditForm(page, "Delete").click();
  await message(page, "€34.20 deleted").waitFor();
  await editForm(page).waitFor({ state: "detached" });
  await button(page, "Undo").click();
  await message(page, "€34.20 is back").waitFor();
  expect(sent).toEqual([
    { action: "DELETE", content: { version: 3 } },
    { action: "restore", content: { version: 4 } },
  ]);
}, 30_000);

test("while deleting, the form is locked, and a second tap sends nothing", async () => {
  const page = await openLunch(getPage());
  const sending = Promise.withResolvers<void>();
  const sent = await answerExisting(page, [
    async (route) => {
      await sending.promise;
      await route.fulfill({ json: { version: 4 } });
    },
  ]);
  await inEditForm(page, "Delete").dblclick();
  // By force, because it says that it takes no tap.
  await inEditForm(page, "Deleting").click({ force: true });
  const open = editForm(page).locator("form :is(input, button, textarea):enabled");
  expect(await open.count()).toBe(0);
  sending.resolve();
  await message(page, "€34.20 deleted").waitFor();
  expect(sent).toHaveLength(1);
}, 30_000);

test("with only the keyboard, the focus stays in the form while deleting, and moves on after it", async () => {
  const page = await openLunch(getPage());
  const sending = Promise.withResolvers<void>();
  await answerExisting(page, [
    async (route) => {
      await sending.promise;
      await refuse("too_many_requests", 429)(route);
    },
  ]);
  await inEditForm(page, "Delete").focus();
  await page.keyboard.press("Enter");
  await inEditForm(page, "Deleting").waitFor();
  const isInForm = () => editForm(page).evaluate((panel) => panel.contains(document.activeElement));
  await page.waitForFunction(() => document.activeElement !== document.body);
  expect(await isInForm()).toBe(true);
  sending.resolve();
  const problem = editForm(page).getByRole("alert");
  await problem.waitFor();
  expect(await hasFocus(problem)).toBe(true);
}, 30_000);

test("after a lost answer, the form is locked, and Try again finds that it is deleted", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page, [lose, gone]);
  await inEditForm(page, "Delete").click();
  await editForm(page).getByText("whether this expense was deleted.").waitFor();
  const open = editForm(page).locator("form :is(input, button, textarea):enabled");
  expect(await open.count()).toBe(0);
  expect(sent).toHaveLength(1);

  await inEditForm(page, "Try again").click();
  await message(page, "€34.20 deleted").waitFor();
  await editForm(page).waitFor({ state: "detached" });
  await button(page, "Undo").click();
  await message(page, "€34.20 is back").waitFor();
  expect(sent.map(({ content }) => content.version)).toEqual([3, 3, 4]);
}, 30_000);

test("closing after a lost answer says that it may have been deleted", async () => {
  const page = await openLunch(getPage());
  await answerExisting(page, [lose]);
  await inEditForm(page, "Delete").click();
  await editForm(page).getByText("We could not find out").waitFor();
  await inEditForm(page, "Close").last().click();
  await message(page, "This expense may have been deleted").waitFor();
}, 30_000);

test("a clear refusal says so and unlocks the form", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page, [refuse("too_many_requests", 429)]);
  await inEditForm(page, "Delete").click();
  await editForm(page).getByRole("alert").getByText("Too many tries.").waitFor();
  await amount(page).fill("12");
  await inEditForm(page, "Save").click();
  await message(page, "€12.00 saved").waitFor();
  expect(sent.map(({ action }) => action)).toEqual(["DELETE", "PUT"]);
}, 30_000);

test("an expense that someone else changed is shown as it is now, before it is deleted", async () => {
  const page = await openLunch(getPage(), { expenses: [{ ...LUNCH, description: null }] });
  const sent = await answerExisting(page, [conflict(BY_SAM)]);
  await inEditForm(page, "Delete").click();
  const problem = editForm(page).getByRole("alert");
  await problem.getByText("so it is still here. Delete it anyway?").waitFor();
  // One card with the whole expense, because there is no version to choose.
  const cards = await editForm(page).locator("dl").locator("..").allInnerTexts();
  expect(cards.map((card) => card.split(/\n+/))).toEqual([
    [
      ...["Saved now", "Amount", "€38.00", "was €34.20", "Category", "Dining out"],
      ...["Date", "15 Jan", "Paid by", "Alex in Oak Street", "For whom", "Everyone"],
      ...["Shop or note", "Lunch", "was empty"],
    ],
  ]);
  await inEditForm(page, "Delete expense").click();
  await message(page, "€38.00 deleted").waitFor();
  expect(sent.map(({ content }) => content.version)).toEqual([3, 5]);
}, 30_000);

test("Keep expense closes the form and changes nothing", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page, [conflict(BY_SAM)]);
  await inEditForm(page, "Delete").click();
  await inEditForm(page, "Keep expense").click();
  await editForm(page).waitFor({ state: "detached" });
  expect(sent).toHaveLength(1);
  expect(await page.getByRole("listitem").filter({ hasText: "deleted" }).count()).toBe(0);
}, 30_000);

test("after a refused Delete expense, Save does not bring back the old values", async () => {
  const page = await openLunch(getPage());
  const tooMany = refuse("too_many_requests", 429);
  const sent = await answerExisting(page, [conflict(BY_SAM), tooMany]);
  await inEditForm(page, "Delete").click();
  await inEditForm(page, "Delete expense").click();
  await editForm(page).getByText("Too many tries.").waitFor();
  expect(await amount(page).inputValue()).toBe("38.00");
  await inEditForm(page, "Save").click();
  await editForm(page).waitFor({ state: "detached" });
  expect(sent.map(({ action }) => action)).toEqual(["DELETE", "DELETE"]);
}, 30_000);

test("a refund starts from what is saved now, not from what was opened", async () => {
  const page = await openLunch(getPage());
  await answerExisting(page, [conflict(BY_SAM), refuse("too_many_requests", 429)]);
  await inEditForm(page, "Delete").click();
  await inEditForm(page, "Delete expense").click();
  await inEditForm(page, "Add refund").click();
  await page.getByRole("dialog", { name: "Add refund" }).waitFor();
  expect(await amount(page).inputValue()).toBe("38.00");
}, 30_000);

test("when only the version is another one, it is deleted without a question", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page, [conflict({ ...LUNCH, version: 5 })]);
  await inEditForm(page, "Delete").click();
  await message(page, "€34.20 deleted").waitFor();
  expect(sent.map(({ content }) => content.version)).toEqual([3, 5]);
}, 30_000);

test("when someone else deleted it first, nobody gets an Undo for it", async () => {
  const page = await openLunch(getPage());
  await answerExisting(page, [gone]);
  await inEditForm(page, "Delete").click();
  await editForm(page).getByText("This expense was deleted while you were editing.").waitFor();
  expect(await button(page, "Undo").count()).toBe(0);
}, 30_000);

test("after a lost Undo, trying again finds that the expense is back", async () => {
  const page = await openLunch(getPage());
  const sent = await answerExisting(page, [
    (route) => route.fulfill({ json: { version: 4 } }),
    lose,
    conflict({ ...LUNCH, version: 5 }),
  ]);
  await inEditForm(page, "Delete").click();
  await button(page, "Undo").click();
  await message(page, "We could not find out whether €34.20 is back").waitFor();
  expect(sent).toHaveLength(2);
  await button(page, "Try again").click();
  await message(page, "€34.20 is back").waitFor();
  expect(sent).toHaveLength(3);
}, 30_000);

test("Undo never brings back an expense that was changed in between", async () => {
  const page = await openLunch(getPage());
  await answerExisting(page, [lose, gone, gone]);
  await inEditForm(page, "Delete").click();
  await inEditForm(page, "Try again").click();
  await button(page, "Undo").click();
  await message(page, "so it was not brought back").waitFor();
}, 30_000);

test.each([
  { answer: lose, text: "This expense may have been deleted" },
  { answer: refuse("too_many_requests", 429), text: "This expense was not deleted" },
  { answer: conflict(BY_SAM), text: "It is still here." },
])(
  "when the form was closed while deleting, a message says: $text",
  async ({ answer, text }) => {
    const page = await openLunch(getPage());
    const sending = Promise.withResolvers<void>();
    await answerExisting(page, [
      async (route) => {
        await sending.promise;
        await answer(route);
      },
    ]);
    await inEditForm(page, "Delete").click();
    await inEditForm(page, "Deleting").waitFor();
    await inEditForm(page, "Close").click();
    await editForm(page).waitFor({ state: "detached" });
    sending.resolve();
    await message(page, text).waitFor();
  },
  30_000,
);
