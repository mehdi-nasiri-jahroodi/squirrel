import { expect, test } from "bun:test";
import type { Page, Route } from "playwright";
import {
  amount,
  answerSaving,
  form,
  inDialog,
  inForm,
  message,
  OAK,
  openForm,
  openOak,
  PHONE,
} from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";
import { homeId } from "./signed-in-as.ts";

// Saving ended without a clear answer, so nobody knows whether the expense is saved.
const getPage = openApp();

const lose = (route: Route) => route.abort();
const refuse = (code: string, status: number) => (route: Route) =>
  route.fulfill({ status, json: { code, requestId: "a1b2" } });
const UNCLEAR = "We could not find out whether this expense was saved.";

// Everything inside the form that could change the expense.
const readOpenControls = (page: Page) =>
  form(page).locator("form :is(input, button, textarea):enabled").count();

async function saveWithout(page: Page, action = "Save") {
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inDialog(page, "Shop or note").fill("Fuel");
  await inForm(page, action).click();
  await form(page).getByRole("alert").getByText(UNCLEAR).waitFor();
}

test.each([
  { failure: "no connection", answer: lose },
  { failure: "a mistake of the API", answer: refuse("internal_error", 500) },
])(
  "after $failure, the form is locked, and Try again sends exactly the same",
  async ({ answer }) => {
    const page = await openOak(getPage());
    const sent = await answerSaving(page, [answer, answer]);
    await saveWithout(page);

    expect(await hasFocus(form(page).getByRole("alert"))).toBe(true);
    expect(await readOpenControls(page)).toBe(0);
    expect(await amount(page).inputValue()).toBe("5");
    expect(await inDialog(page, "Shop or note").inputValue()).toBe("Fuel");
    expect(await inForm(page, "Save").count()).toBe(0);
    expect(await inForm(page, "Save and add another").count()).toBe(0);

    await inForm(page, "Try again").click();
    await message(page, "€5.00 saved").waitFor();
    await form(page).waitFor({ state: "detached" });
    expect(sent).toHaveLength(3);
    expect(sent[1]).toEqual(sent[0]);
    expect(sent[2]).toEqual(sent[0]);
  },
  30_000,
);

test("while saving, nothing can be changed, and the focus stays in the form", async () => {
  const page = await openOak(getPage());
  const sending = Promise.withResolvers<void>();
  await answerSaving(page, [
    async (route) => {
      await sending.promise;
      await refuse("invalid_input", 400)(route);
    },
  ]);
  await openForm(page);
  await inForm(page, "Car").click();
  await amount(page).fill("5");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector("form fieldset:disabled"));
  expect(await readOpenControls(page)).toBe(0);
  expect(await hasFocus(inForm(page, "Save"))).toBe(true);
  await page.keyboard.type("7");
  expect(await amount(page).inputValue()).toBe("5");

  sending.resolve();
  await form(page).getByRole("alert").waitFor();
  expect(await readOpenControls(page)).toBeGreaterThan(0);
}, 30_000);

test("a clear refusal unlocks the form, and the corrected expense is saved", async () => {
  const page = await openOak(getPage());
  const sent = await answerSaving(page, [refuse("too_many_requests", 429)]);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await form(page).getByRole("alert").getByText("Too many tries.").waitFor();
  await amount(page).fill("6");
  await inForm(page, "Save").click();
  await message(page, "€6.00 saved").waitFor();
  expect(sent).toMatchObject([{ amountMinor: 500 }, { amountMinor: 600 }]);
}, 30_000);

test("after a lost answer, too many requests change nothing, and a refusal of the content unlocks", async () => {
  const page = await openOak(getPage());
  await answerSaving(page, [
    lose,
    lose,
    refuse("too_many_requests", 429),
    refuse("category_not_found", 404),
  ]);
  await saveWithout(page);
  await inForm(page, "Try again").click();
  await form(page).getByText("Wait a minute, then try again").waitFor();
  expect(await readOpenControls(page)).toBe(0);

  await inForm(page, "Try again").click();
  await form(page).getByText("This category does not exist any more.").waitFor();
  expect(await readOpenControls(page)).toBeGreaterThan(0);
  await inForm(page, "Groceries").click();
  await inForm(page, "Save").click();
  await message(page, "€5.00 saved").waitFor();
}, 30_000);

test("after a lost Save and add another, Try again starts the next expense", async () => {
  const page = await openOak(getPage());
  const sent = await answerSaving(page, [lose, lose]);
  await saveWithout(page, "Save and add another");
  await inForm(page, "Try again").click();
  await message(page, "€5.00 saved").waitFor();
  expect(await amount(page).inputValue()).toBe("");
  expect(await hasFocus(amount(page))).toBe(true);
  await amount(page).fill("6");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await form(page).waitFor({ state: "detached" });
  expect(sent.at(-1)?.id).not.toBe(sent[0]?.id);
}, 30_000);

test.each(["Close", "the back button"])(
  "leaving with %s says that it may have been saved, and the list loads again",
  async (way) => {
    await getPage().setViewportSize(PHONE);
    const page = await openOak(getPage());
    await answerSaving(page, [lose, lose]);
    await openForm(page);
    await amount(page).fill("5");
    await inForm(page, "Car").click();
    await inForm(page, "Save").click();
    await form(page).getByText(UNCLEAR).waitFor();
    await page.waitForLoadState("networkidle");

    const loading = page.waitForRequest(
      (request) =>
        request.method() === "GET" && request.url().includes(`${homeId(OAK)}/expenses?start=`),
    );
    if (way === "Close") await inForm(page, "Close").last().click();
    else await page.goBack();
    await form(page).waitFor({ state: "detached" });
    await message(page, "This expense may have been saved").waitFor();
    await loading;
    expect(await message(page, "€5.00").count()).toBe(0);

    // The next one starts empty and open.
    await openForm(page);
    expect(await amount(page).inputValue()).toBe("");
    expect(await readOpenControls(page)).toBeGreaterThan(0);
  },
  30_000,
);

test.each([
  { answer: lose, title: "This expense may have been saved" },
  { answer: refuse("invalid_input", 400), title: "This expense was not saved" },
])(
  "when the form was closed while saving, a message says: $title",
  async ({ answer, title }) => {
    const page = await openOak(getPage());
    const sending = Promise.withResolvers<void>();
    await answerSaving(page, [
      async (route) => {
        await sending.promise;
        await answer(route);
      },
      answer,
    ]);
    await openForm(page);
    await amount(page).fill("5");
    await inForm(page, "Car").click();
    await inForm(page, "Save").click();
    await inForm(page, "Close").click();
    await form(page).waitFor({ state: "detached" });
    expect(await message(page, "This expense").count()).toBe(0);
    sending.resolve();
    await message(page, title).waitFor();
  },
  30_000,
);

test("an expense that someone changed or deleted since is not reported as it was sent", async () => {
  const page = await openOak(getPage());
  await answerSaving(page, [
    lose,
    lose,
    (route) =>
      route.fulfill({
        status: 201,
        json: { ...route.request().postDataJSON(), amountMinor: 700, version: 2 },
      }),
  ]);
  await saveWithout(page);
  await inForm(page, "Try again").click();
  await form(page).waitFor({ state: "detached" });
  await message(page, "Someone has changed or deleted it since.").waitFor();
  expect(await message(page, "€5.00").count()).toBe(0);
  expect(await message(page, "€7.00").count()).toBe(0);
  // It would take back the change of someone else.
  expect(await button(page, "Undo").count()).toBe(0);
}, 30_000);
