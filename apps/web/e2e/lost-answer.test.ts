import { expect, test } from "bun:test";
import {
  amount,
  answerSaving,
  conflict,
  form,
  inForm,
  message,
  openForm,
  openOak,
} from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";
import { hasFocus } from "./sign-in-page.ts";

// The answer to saving got lost, and the person corrected the expense before the next try.
const getPage = openApp();

// Saves €5, loses the answer, corrects it to €6, and learns that €5 is saved.
async function openConflict() {
  const page = await openOak(getPage());
  const sent = await answerSaving(page, [
    (route) => route.abort(),
    (route) => route.abort(),
    (route) => route.fulfill(conflict(route.request().postDataJSON(), { amountMinor: 500 })),
  ]);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await form(page).getByRole("alert").waitFor();
  await amount(page).fill("6");
  await inForm(page, "Save").click();
  const question = form(page).getByRole("alert");
  await question.getByText("Your first try was saved after all").waitFor();
  expect(await hasFocus(question)).toBe(true);
  expect(await question.locator("dd").allInnerTexts()).toEqual([
    "€5.00",
    "Car",
    "Today",
    "Alex in Oak Street",
    "Everyone",
  ]);
  expect(await amount(page).inputValue()).toBe("6");
  return { page, id: String(sent[0]?.id) };
}

test("a correction after a lost answer is saved with Save mine, and a third change is noticed", async () => {
  const { page, id } = await openConflict();
  const changes: Record<string, unknown>[] = [];
  await page.route(`**/expenses/${id}`, async (route) => {
    const change = route.request().postDataJSON();
    changes.push(change);
    if (changes.length === 1) {
      await route.fulfill(conflict({ id, ...change }, { amountMinor: 700, version: 2 }));
    } else await route.fulfill({ json: { id, ...change, version: 3 } });
  });

  await inForm(page, "Save mine").click();
  const question = form(page).getByRole("alert");
  await question.getByText("This expense was changed while you were editing").waitFor();
  await question.getByText("€7.00").waitFor();
  await inForm(page, "Save mine").click();
  await message(page, "€6.00 saved").waitFor();
  await form(page).waitFor({ state: "detached" });
  expect(changes).toMatchObject([
    { amountMinor: 600, version: 1 },
    { amountMinor: 600, version: 2 },
  ]);
}, 30_000);

test("after a lost answer, the first try can stay as it is", async () => {
  const { page } = await openConflict();
  await inForm(page, "Keep the current one").click();
  await form(page).waitFor({ state: "detached" });
  await message(page, "€5.00 saved").waitFor();
}, 30_000);

test("closing the form before a conflict arrives says that the correction is not saved", async () => {
  const page = await openOak(getPage());
  const sending = Promise.withResolvers<void>();
  await answerSaving(page, [
    (route) => route.abort(),
    (route) => route.abort(),
    async (route) => {
      await sending.promise;
      await route.fulfill(conflict(route.request().postDataJSON(), { amountMinor: 500 }));
    },
  ]);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await form(page).getByRole("alert").waitFor();
  await amount(page).fill("6");
  await inForm(page, "Save").click();
  await inForm(page, "Close").click();
  await form(page).waitFor({ state: "detached" });
  sending.resolve();
  await message(page, "€5.00 is saved, but your last change is not.").waitFor();
}, 30_000);

test("while Save mine is on its way, Keep the current one does nothing", async () => {
  const { page, id } = await openConflict();
  const sending = Promise.withResolvers<void>();
  await page.route(`**/expenses/${id}`, async (route) => {
    await sending.promise;
    await route.fulfill({ json: { id, ...route.request().postDataJSON(), version: 2 } });
  });
  await inForm(page, "Save mine").click();
  await inForm(page, "Keep the current one").click();
  expect(await message(page, "saved").count()).toBe(0);
  expect(await form(page).count()).toBe(1);
  sending.resolve();
  await message(page, "€6.00 saved").waitFor();
}, 30_000);

test("an expense that was deleted during the question can only be closed", async () => {
  const { page, id } = await openConflict();
  await page.route(`**/expenses/${id}`, (route) =>
    route.fulfill({ status: 410, json: { code: "expense_deleted", requestId: "a1b2" } }),
  );
  await inForm(page, "Save mine").click();
  await form(page).getByText("This expense was deleted in the meantime.").waitFor();
  expect(await inForm(page, "Keep the current one").count()).toBe(0);
  expect(await inForm(page, "Save mine").count()).toBe(0);
  await inForm(page, "Close").last().click();
  await form(page).waitFor({ state: "detached" });
}, 30_000);
