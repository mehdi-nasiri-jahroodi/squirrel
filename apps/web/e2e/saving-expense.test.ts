import { expect, test } from "bun:test";
import {
  amount,
  answerSaving,
  conflict,
  form,
  inForm,
  message,
  OAK,
  openForm,
  openOak,
  PATH,
  PEOPLE_PATH,
  PHONE,
} from "./expense-form-page.ts";
import { homePage } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import { button, field, hasFocus } from "./sign-in-page.ts";

// What happens on saving a new expense: failures, the next one and "Undo". With invented
// answers; lost ones are in lost-answer.test.ts, and the real API is in adding-expenses.test.ts.
const getPage = openApp();

test("two taps on Save send one expense", async () => {
  const page = await openOak(getPage());
  const sent = await answerSaving(page, [
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.fulfill({
        status: 201,
        json: { ...route.request().postDataJSON(), version: 1 },
      });
    },
  ]);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").dblclick();
  await inForm(page, "Save and add another").click();
  await form(page).waitFor({ state: "detached" });
  expect(sent).toHaveLength(1);
}, 30_000);

test("after a failed save, the form keeps everything, and the next try has the same ID", async () => {
  const page = await openOak(getPage());
  // The app tries a second time by itself.
  const sent = await answerSaving(page, [(route) => route.abort(), (route) => route.abort()]);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await field(page, "Shop or note").fill("Fuel");
  await inForm(page, "Save").click();
  await form(page).getByRole("alert").getByText("There is no connection.").waitFor();
  expect(await amount(page).inputValue()).toBe("5");
  expect(await field(page, "Shop or note").inputValue()).toBe("Fuel");

  await inForm(page, "Save").click();
  await message(page, "€5.00 saved").waitFor();
  expect(sent).toHaveLength(3);
  expect(new Set(sent.map(({ id }) => id)).size).toBe(1);
}, 30_000);

test("Save and add another empties the form, keeps the date and uses a new ID", async () => {
  const page = await openOak(getPage());
  const sent = await answerSaving(page);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await field(page, "Shop or note").fill("Fuel");
  await form(page).getByLabel("Date").click();
  await page.getByRole("button", { name: "Friday 15 January", exact: true }).click();
  await inForm(page, "Save and add another").click();
  await message(page, "€5.00 saved").waitFor();

  expect(await amount(page).inputValue()).toBe("");
  expect(await field(page, "Shop or note").inputValue()).toBe("");
  expect(await form(page).locator("[aria-pressed=true]").count()).toBe(0);
  expect(await hasFocus(amount(page))).toBe(true);
  // Nothing is red while the next one is typed.
  await page.keyboard.type("1.2.");
  expect(await form(page).locator("[aria-invalid=true], [data-invalid]").count()).toBe(0);
  await amount(page).fill("6");
  await inForm(page, "Groceries").click();
  await inForm(page, "Save").click();
  await message(page, "€6.00 saved").waitFor();
  await form(page).waitFor({ state: "detached" });
  expect(sent).toMatchObject([
    { date: "2027-01-15", categoryId: "car" },
    { date: "2027-01-15", categoryId: "groceries", description: null },
  ]);
  expect(sent[0]?.id).not.toBe(sent[1]?.id);
}, 30_000);

test("after a refused Save and add another, Save closes the form", async () => {
  const page = await openOak(getPage());
  await answerSaving(page);
  await openForm(page);
  await inForm(page, "Save and add another").click();
  await form(page).getByText("This is needed.").first().waitFor();
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await form(page).waitFor({ state: "detached" });
}, 30_000);

test("saving on People opens the expenses, and back leads to People with the form closed", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openOak(getPage(), {}, PEOPLE_PATH);
  await answerSaving(page);
  await openForm(page);
  await page.waitForFunction(() => window.history.state?.overlayDepth === 1);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await homePage(page, OAK).waitFor();
  await message(page, "€5.00 saved").waitFor();
  await form(page).waitFor({ state: "detached" });

  await page.goBack();
  await page.getByRole("main", { name: "People" }).waitFor();
  expect(await form(page).count()).toBe(0);
}, 30_000);

test("the message names the day only when the expense is not in the month shown", async () => {
  const page = await openOak(getPage(), {}, `${PATH}?month=2026-12`);
  await answerSaving(page);
  const add = async () => {
    await openForm(page);
    await amount(page).fill("5");
    await inForm(page, "Car").click();
    await inForm(page, "Save").click();
    await form(page).waitFor({ state: "detached" });
  };
  await add();
  await message(page, "On 16 Jan").waitFor();
  expect(new URL(page.url()).search).toBe("?month=2026-12");

  await button(page, "Next month").click();
  await page.getByText("Total spent in January").waitFor();
  await add();
  await message(page, "€5.00 saved").waitFor();
  expect(await message(page, "On 16 Jan").count()).toBe(0);
}, 30_000);

test("a save that ends after the form was closed is said, and nobody is moved to another page", async () => {
  const page = await openOak(getPage(), {}, PEOPLE_PATH);
  const sending = Promise.withResolvers<void>();
  await answerSaving(page, [
    async (route) => {
      await sending.promise;
      await route.fulfill({
        status: 201,
        json: { ...route.request().postDataJSON(), version: 1 },
      });
    },
  ]);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await inForm(page, "Close").click();
  await form(page).waitFor({ state: "detached" });
  sending.resolve();
  await message(page, "€5.00 saved").waitFor();
  expect(await page.getByRole("main", { name: "People" }).count()).toBe(1);
}, 30_000);

test("Undo does nothing when someone changed the expense, and says so", async () => {
  const page = await openOak(getPage());
  await answerSaving(page);
  let deletions = 0;
  await page.route("**/expenses/*?version=1", async (route) => {
    deletions += 1;
    await route.fulfill(conflict({}, {}));
  });
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await button(page, "Undo").click();
  await message(page, "so it was not removed").waitFor();
  expect(deletions).toBe(1);
}, 30_000);

test("two taps on Undo delete once, also while the message is leaving", async () => {
  await getPage().emulateMedia({ reducedMotion: "no-preference" });
  const page = await openOak(getPage());
  await answerSaving(page);
  let deletions = 0;
  await page.route("**/expenses/*?version=1", async (route) => {
    deletions += 1;
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.fulfill({ json: { version: 2 } });
  });
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await button(page, "Undo").dblclick();
  await message(page, "€5.00 removed").waitFor();
  expect(deletions).toBe(1);
}, 30_000);

test("Undo without a connection is not repeated by itself", async () => {
  const page = await openOak(getPage());
  await answerSaving(page);
  let deletions = 0;
  await page.route("**/expenses/*?version=1", async (route) => {
    deletions += 1;
    await route.abort();
  });
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await inForm(page, "Save").click();
  await button(page, "Undo").click();
  await message(page, "There is no connection.").waitFor();
  expect(deletions).toBe(1);
}, 30_000);
