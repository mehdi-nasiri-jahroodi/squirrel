import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import { chooseInProfile, homePage } from "./home-page.ts";
import {
  amount,
  answerSaving,
  form,
  inForm,
  message,
  OAK,
  openForm,
  openOak,
  PATH,
  PHONE,
} from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";
import { button, field, hasFocus } from "./sign-in-page.ts";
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
  await field(page, "Shop or note").fill("  Returned shoes ");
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
  await page.waitForFunction(() => document.activeElement?.textContent === "Utilities");

  await amount(page).focus();
  await page.keyboard.press("Enter");
  await message(page, "€7.50 saved").waitFor();
  await form(page).waitFor({ state: "detached" });
  expect(sent).toMatchObject([{ amountMinor: 750, categoryId: "utilities" }]);
}, 30_000);

test("a missing amount or category, zero, and 1,250 are refused in words", async () => {
  const page = await openOak(getPage());
  const sent = await answerSaving(page);
  await openForm(page);
  await inForm(page, "Save").click();
  await form(page).getByText("This is needed.").first().waitFor();
  expect(await hasFocus(amount(page))).toBe(true);

  await page.keyboard.type("1,250");
  await form(page).getByText("Write thousands without a separator").waitFor();
  expect(await amount(page).inputValue()).toBe("1,250");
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

test("an empty month offers to add an expense", async () => {
  const page = getPage();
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

test("date, paid by and for whom stand side by side in a wide window, and below each other on a phone", async () => {
  const page = await openOak(getPage());
  await openForm(page);
  const readPlaces = () =>
    Promise.all(
      ["Date", "Paid by", "For whom"].map(async (label) => {
        const box = await form(page).getByLabel(label).boundingBox();
        if (!box) throw new Error(`${label} is not visible`);
        return box;
      }),
    );
  const wide = await readPlaces();
  expect(new Set(wide.map(({ y }) => y)).size).toBe(1);
  // The outer corners are large, and those between the fields small.
  const corners = await form(page)
    .getByLabel("Date")
    .evaluate((node) => getComputedStyle(node).borderRadius);
  expect(corners).toBe("20px 6px 6px");

  await page.setViewportSize(PHONE);
  await inForm(page, "Change").click();
  const narrow = await readPlaces();
  expect(new Set(narrow.map(({ x }) => x)).size).toBe(1);
  expect(new Set(narrow.map(({ y }) => y)).size).toBe(3);
}, 30_000);

// A real keyboard exists only on a real phone. This proves that the panel follows what is visible.
test("on a phone, Save stays above what covers the lower half of the screen", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openOak(getPage());
  await openForm(page);
  const readEnd = async () => {
    const box = await inForm(page, "Save").boundingBox();
    return box ? box.y + box.height : Number.NaN;
  };
  expect(await readEnd()).toBeGreaterThan(PHONE.height - 40);

  await page.evaluate(() => {
    const visible = window.visualViewport;
    if (!visible) throw new Error("This browser has no visual viewport");
    Object.defineProperty(visible, "height", { value: 400, configurable: true });
    visible.dispatchEvent(new Event("resize"));
  });
  expect(await readEnd()).toBeLessThanOrEqual(400);
  expect(await readEnd()).toBeGreaterThan(360);
}, 30_000);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake in the form in $colorScheme, $direction, and it fits",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openOak(getPage(), { recentUses: { subscriptions: 1 } });
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const check = async (role = "dialog") => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
        page.viewportSize()?.width ?? 0,
      );
      const opened = new AxeBuilder({ page }).include(`[role=${role}]`);
      const { violations } = await opened.analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    };
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      await openForm(page);
      await check();
      if (width < 768) await inForm(page, "Change").click();
      await inForm(page, "Save").click();
      await form(page).getByText("This is needed.").first().waitFor();
      await check();
      await inForm(page, "More").click();
      await page.getByRole("dialog", { name: "Choose a category" }).waitFor();
      await check();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog", { name: "Choose a category" }).waitFor({ state: "detached" });
      await inForm(page, "Close").click();
      await form(page).waitFor({ state: "detached" });
    }
  },
  30_000,
);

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
