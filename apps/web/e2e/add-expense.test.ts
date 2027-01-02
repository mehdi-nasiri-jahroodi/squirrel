import { expect, test } from "bun:test";
import { LIST_WIDTH } from "./expenses-page.ts";
import { chooseInProfile, homePage } from "./home-page.ts";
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
  PATH,
  PHONE,
} from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";
import { homeId, signInAs } from "./signed-in-as.ts";

// Filling in the form for a new expense. What happens on saving is in saving-expense.test.ts.
const getPage = openApp();
const ME = `me-${homeId(OAK)}`;

test("on a phone, three taps and the amount save an expense for today, by me, for everyone", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openOak(getPage());
  const sent = await answerSaving(page);

  await button(page, "Add expense").click();
  await page.waitForFunction(() => document.activeElement?.tagName === "INPUT");
  await page.keyboard.type("34.20");
  await form(page).getByText("Today, paid by Alex in Oak Street, for everyone").waitFor();
  await inForm(page, "Groceries").click();
  await inForm(page, "Save").click();

  await form(page).waitFor({ state: "detached" });
  await message(page, "€34.20 saved").waitFor();
  expect(sent).toEqual([
    {
      id: expect.any(String),
      amountMinor: 3420,
      currency: "EUR",
      categoryId: "groceries",
      date: "2027-01-16",
      paidBy: ME,
      forWhom: null,
      description: null,
    },
  ]);
}, 30_000);

test("the date is the one of this device, not of the home", async () => {
  const page = await openOak(getPage());
  // 01:30 on 17 January in Tehran, and still 16 January in Berlin.
  await page.clock.setFixedTime(new Date("2027-01-16T22:00Z"));
  const sent = await answerSaving(page);
  await openForm(page);
  await amount(page).fill("5");
  await inForm(page, "Car").click();
  await page.keyboard.press("Tab");
  await inForm(page, "Save").click();
  await message(page, "€5.00 saved").waitFor();
  expect(sent).toMatchObject([{ date: "2027-01-17" }]);
}, 30_000);

test("the details can be changed on a phone: only adults pay, and everyone can be chosen", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openOak(getPage());
  const sent = await answerSaving(page);
  await openForm(page);
  expect(await form(page).getByLabel("Paid by").isVisible()).toBe(false);
  await inForm(page, "Change").click();
  expect(await hasFocus(form(page).getByRole("group", { name: "Details" }))).toBe(true);

  await form(page).getByLabel("Paid by").click();
  const payers = page.getByRole("dialog", { name: "Paid by" });
  expect(await payers.locator("[aria-pressed]").allInnerTexts()).toEqual([
    "Alex in Oak Street",
    "Sam",
  ]);
  await payers.getByRole("button", { name: "Sam" }).click();
  await form(page).getByLabel("For whom").click();
  const people = page.getByRole("dialog", { name: "For whom" });
  expect(await people.locator("[aria-pressed]").allInnerTexts()).toEqual([
    "Everyone",
    "Alex in Oak Street",
    "Sam",
    "Mika",
  ]);
  await people.getByRole("button", { name: "Mika" }).click();
  await form(page).getByLabel("Date").click();
  await page.getByRole("button", { name: "Friday 15 January", exact: true }).click();
  await inDialog(page, "Shop or note").fill("  Returned shoes ");
  await form(page).getByRole("switch", { name: "Refund" }).click();
  await amount(page).fill("25");
  await inForm(page, "Shopping").click();
  await inForm(page, "Save").click();

  await message(page, "-€25.00 saved").waitFor();
  expect(sent).toMatchObject([
    {
      amountMinor: -2500,
      date: "2027-01-15",
      paidBy: "sam",
      forWhom: "mika",
      description: "Returned shoes",
    },
  ]);
}, 30_000);

test("a refund chosen in a wide window stays visible when the window gets narrow", async () => {
  const page = await openOak(getPage());
  await openForm(page);
  const refund = form(page).getByRole("switch", { name: "Refund" });
  await refund.click();
  await page.setViewportSize(PHONE);
  expect(await refund.isVisible()).toBe(true);
}, 30_000);

test("on a phone, the hint about a pasted minus shows the switch it names", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openOak(getPage());
  const sent = await answerSaving(page);
  await openForm(page);
  const refund = form(page).getByRole("switch", { name: "Refund" });
  expect(await refund.isVisible()).toBe(false);

  await amount(page).fill("-25");
  await form(page).getByText("For money back, turn on Refund.").waitFor();
  expect(await refund.isVisible()).toBe(true);
  expect(await inForm(page, "Change").count()).toBe(0);
  expect(await hasFocus(amount(page))).toBe(true);

  await refund.click();
  await amount(page).fill("-25");
  await inForm(page, "Shopping").click();
  await inForm(page, "Save").click();
  await message(page, "-€25.00 saved").waitFor();
  expect(sent).toMatchObject([{ amountMinor: -2500 }]);
}, 30_000);

test("an expense can be added with only the keyboard, also with a category from More", async () => {
  const page = await openOak(getPage());
  const sent = await answerSaving(page);
  await button(page, "Add expense").focus();
  await page.keyboard.press("Enter");
  await amount(page).waitFor();
  await page.keyboard.type("7,5");
  for (let chip = 0; chip < 5; chip += 1) await page.keyboard.press("Tab");
  expect(await hasFocus(inForm(page, "More"))).toBe(true);
  await page.keyboard.press("Enter");
  const all = page.getByRole("dialog", { name: "Choose a category" });
  await all.waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  // The arrow keys move on and choose, and the list stays open until Enter.
  for (const name of ["Dining out", "Shopping", "Car", "Rent", "Utilities"]) {
    await page.keyboard.press("ArrowDown", { delay: 50 });
    await all.getByRole("radio", { name, checked: true }).waitFor();
  }
  await page.keyboard.press("Enter");
  await all.waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement?.textContent === "More");

  await amount(page).focus();
  await page.keyboard.press("Enter");
  await message(page, "€7.50 saved").waitFor();
  await form(page).waitFor({ state: "detached" });
  expect(sent).toMatchObject([{ amountMinor: 750, categoryId: "utilities" }]);
}, 30_000);

test("a missing amount or category, zero, and two separators are refused in words", async () => {
  const page = await openOak(getPage());
  const sent = await answerSaving(page);
  await openForm(page);
  await inForm(page, "Save").click();
  await form(page).getByText("This is needed.").first().waitFor();
  expect(await hasFocus(amount(page))).toBe(true);

  await page.keyboard.type("1.2.");
  await form(page).getByText("This is not an amount.").waitFor();
  expect(await amount(page).inputValue()).toBe("1.2.");
  await amount(page).fill("0");
  await form(page).getByText("The amount cannot be zero.").waitFor();
  await amount(page).fill("1250");
  await inForm(page, "Save").click();
  expect(await hasFocus(form(page).getByRole("group", { name: "Category" }))).toBe(true);
  expect(sent).toEqual([]);
}, 30_000);

test("only with two homes, the form names the one it adds to", async () => {
  const page = await openOak(getPage());
  await openForm(page);
  expect(await form(page).getByText("In Oak Street", { exact: true }).count()).toBe(0);

  await signInAs(page, "Alex", [{ name: OAK }, { name: "Beach house" }]);
  await page.goto(`/homes/${homeId("Beach house")}/expenses`);
  await openForm(page);
  await form(page).getByText("In Beach house", { exact: true }).waitFor();
}, 30_000);

test("what was typed for one home does not move to another", async () => {
  const page = getPage();
  await signInAs(page, "Alex", [{ name: OAK }, { name: "Beach house" }]);
  await page.goto(PATH);
  await button(page, OAK).first().click();
  await page.getByRole("button", { name: "Beach house" }).click();
  await homePage(page, "Beach house").waitFor();
  await openForm(page);
  await amount(page).fill("5");
  await page.waitForFunction(() => window.history.state?.overlayDepth === 1);

  // Past the entry of the open form, straight to the home before.
  await page.evaluate(() => window.history.go(-2));
  await homePage(page, OAK).waitFor();
  await form(page).waitFor({ state: "detached" });
  await openForm(page);
  await form(page).getByText("In Oak Street", { exact: true }).waitFor();
  expect(await amount(page).inputValue()).toBe("");
}, 30_000);

// The back button closes an open form by itself. So here only the address changes, and the form
// closes because every home has its own.
test("a form that is open when the home changes does not stay open for the other home", async () => {
  const page = getPage();
  await signInAs(page, "Alex", [{ name: OAK }, { name: "Beach house" }]);
  await page.goto(PATH);
  await openForm(page);
  await amount(page).fill("5");
  await page.waitForFunction(() => window.history.state?.overlayDepth === 1);
  await page.evaluate(
    (path) => window.history.pushState({}, "", path),
    `/homes/${homeId("Beach house")}/expenses`,
  );
  await homePage(page, "Beach house").waitFor();
  expect(await form(page).count()).toBe(0);
}, 30_000);

test("an empty month offers to add an expense", async () => {
  const page = getPage();
  // A wider window has the first row of the table for this.
  await page.setViewportSize(LIST_WIDTH);
  await signInAs(page, "Alex", [{ name: OAK, expenses: [] }]);
  await page.goto(PATH);
  await page.getByText("No expenses in").waitFor();
  await page.getByRole("main").getByRole("button", { name: "Add expense" }).click();
  await amount(page).waitFor();
}, 30_000);

test("when the home cannot be loaded, the form says so", async () => {
  const page = getPage();
  await signInAs(page, "Alex", [{ name: OAK }]);
  await page.route(`**/api/households/${homeId(OAK)}`, (route) =>
    route.fulfill({ status: 429, json: { code: "too_many_requests", requestId: "a1b2" } }),
  );
  await page.goto(PATH);
  await button(page, "Add expense").click();
  await form(page).getByText("The form could not be loaded.").waitFor();
}, 30_000);

test("a form that was closed starts empty the next time, also on another page", async () => {
  const page = await openOak(getPage());
  await openForm(page);
  await amount(page).fill("5");
  await page.keyboard.press("Escape");
  await form(page).waitFor({ state: "detached" });
  await chooseInProfile(page, "People");
  await openForm(page);
  expect(await amount(page).inputValue()).toBe("");
}, 30_000);
