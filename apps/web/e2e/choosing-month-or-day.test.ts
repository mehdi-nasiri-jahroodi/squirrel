import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { answerExisting, answerSaving } from "./expense-form-page.ts";
import {
  EXPENSES,
  month,
  OAK,
  openExpenses,
  PATH,
  PHONE,
  readAddress,
  readPeriod,
  waitForExpenses,
} from "./expenses-page.ts";
import { openApp } from "./open-app.ts";
import { button, field, hasFocus } from "./sign-in-page.ts";
import { buildExpense } from "./signed-in-as.ts";

// Choosing a month or one day in the calendar behind the title.
const getPage = openApp();
const NOW = "2027-01-16T12:00Z";

const calendar = (page: Page) => page.getByRole("dialog", { name: "Choose a month or a day" });
const inCalendar = (page: Page, name: string) =>
  calendar(page).getByRole("button", { name, exact: true });
const readRows = (page: Page) => page.getByRole("main").getByRole("listitem").allInnerTexts();
const readTotal = (page: Page) => page.locator("main [aria-live]").innerText();

async function openCalendar(page: Page, title: string) {
  await button(page, title).click();
  await calendar(page).getByRole("grid").waitFor();
}

test("a month of another year is chosen, and its days can be chosen next", async () => {
  const page = getPage();
  await openExpenses(page, NOW);
  await openCalendar(page, "January 2027");
  expect(await inCalendar(page, "Jan").getAttribute("aria-pressed")).toBe("true");

  await inCalendar(page, "Previous year").click();
  const request = page.waitForRequest("**/api/**/expenses?*");
  await inCalendar(page, "Mar").click();
  expect(readPeriod((await request).url())).toEqual({ start: "2026-03-01", end: "2026-03-31" });
  expect(await readAddress(page)).toBe(`${PATH}?month=2026-03`);
  await calendar(page).getByRole("grid", { name: "Or one day in March" }).waitFor();

  await inCalendar(page, "Sunday 15 March").click();
  await calendar(page).waitFor({ state: "detached" });
  await month(page, "15 March 2026").waitFor();
  expect(await readAddress(page)).toBe(`${PATH}?day=2026-03-15`);
  await page.getByText("No expenses on Sunday 15 March").waitFor();
}, 30_000);

test("one day shows only its rows and its total, and one button leads back to the month", async () => {
  const page = getPage();
  await openExpenses(page, NOW);
  await openCalendar(page, "January 2027");
  expect(await calendar(page).getByRole("button", { name: "has expenses" }).count()).toBe(2);
  await inCalendar(page, "Friday 15 January, has expenses").click();
  await month(page, "15 January 2027").waitFor();

  // The day stands in the title and beside the total, so not above the rows as well.
  expect(await page.locator("main section").allInnerTexts()).toEqual([
    "Shopping\nSam, Returned shoes\n-€25.00",
  ]);
  expect(await readTotal(page)).toBe("Total spent on Friday 15 January\n-€25.00");

  await button(page, "Show all of January").click();
  await month(page, "January 2027").waitFor();
  expect(await readRows(page)).toHaveLength(3);
  expect(await readTotal(page)).toBe("Total spent in January\n€21.20");
  expect(await button(page, "Show all of January").count()).toBe(0);
  expect(await hasFocus(page.getByRole("main"))).toBe(true);
}, 30_000);

test("with a start day of 25, the calendar and the arrows follow the budget month", async () => {
  const page = getPage();
  const expenses = [
    buildExpense(OAK, { date: "2027-02-24", amountMinor: 300 }),
    buildExpense(OAK, { date: "2027-01-25", amountMinor: 200 }),
  ];
  const period = await openExpenses(page, NOW, { monthStartDay: 25, expenses }, "?month=2027-02");
  expect(period).toEqual({ start: "2027-01-25", end: "2027-02-24" });
  await openCalendar(page, "February 2027");
  const days = calendar(page).getByRole("grid", { name: "Or one day in February" });
  expect(await days.getByRole("button").first().getAttribute("aria-label")).toBe(
    "Monday 25 January, has expenses",
  );
  expect(await days.getByRole("button").last().getAttribute("aria-label")).toBe(
    "Wednesday 24 February, has expenses",
  );

  await inCalendar(page, "Monday 25 January, has expenses").click();
  await month(page, "25 January 2027").waitFor();
  expect(await readTotal(page)).toContain("€2.00");
  await button(page, "Show all of February").waitFor();

  // The day before belongs to another budget month, which is loaded.
  const request = page.waitForRequest("**/api/**/expenses?*");
  await button(page, "Previous day").click();
  await month(page, "24 January 2027").waitFor();
  expect(readPeriod((await request).url())).toEqual({ start: "2026-12-25", end: "2027-01-24" });
  await button(page, "Show all of January").waitFor();
  await button(page, "Next day").click();
  await month(page, "25 January 2027").waitFor();
}, 30_000);

test("Go to today opens the day of the home, not of the device", async () => {
  const page = getPage();
  // 01:30 on 17 January in Tehran, where the browser is.
  await openExpenses(page, "2027-01-16T22:00Z", {}, "?month=2025-06");
  await openCalendar(page, "June 2025");
  await inCalendar(page, "Go to today").click();
  await month(page, "16 January 2027").waitFor();
  await waitForExpenses(page);
  expect(await readRows(page)).toHaveLength(2);

  await openCalendar(page, "16 January 2027");
  const today = inCalendar(page, "Saturday 16 January, has expenses");
  expect(await today.getAttribute("aria-current")).toBe("date");
  expect(await today.getAttribute("aria-pressed")).toBe("true");
}, 30_000);

test("the day stays after a reload, and the back button returns to the month", async () => {
  const page = getPage();
  await openExpenses(page, NOW);
  await openCalendar(page, "January 2027");
  await inCalendar(page, "Friday 15 January, has expenses").click();
  await month(page, "15 January 2027").waitFor();
  await page.reload();
  await month(page, "15 January 2027").waitFor();
  await waitForExpenses(page);
  expect(await readRows(page)).toHaveLength(1);
  await page.goBack();
  await month(page, "January 2027").waitFor();
}, 30_000);

test("the calendar works with the keyboard alone", async () => {
  const page = getPage();
  await openExpenses(page, NOW, {}, "?day=2027-01-15");
  await button(page, "15 January 2027").focus();
  await page.keyboard.press("Enter");
  const chosen = inCalendar(page, "Friday 15 January, has expenses");
  await chosen.waitFor();
  for (let steps = 0; steps < 20 && !(await hasFocus(chosen)); steps += 1) {
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await calendar(page).waitFor({ state: "detached" });
  await month(page, "16 January 2027").waitFor();
  // The button of the calendar has the focus again.
  await page.waitForFunction(() => document.activeElement?.textContent?.includes("16 January"));
}, 30_000);

test("on a phone, the calendar is a sheet, and back leads through what was chosen", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  // The sheet has an entry of its own in the history. After closing, it is skipped a moment later.
  const waitForSheetEntry = (isThere: boolean) =>
    page.waitForFunction((there) => (history.state?.overlayDepth === 1) === there, isThere);
  await openExpenses(page, NOW);
  await openCalendar(page, "January");
  await inCalendar(page, "Mar").click();
  await calendar(page).getByRole("grid", { name: "Or one day in March" }).waitFor();
  await inCalendar(page, "Monday 15 March").click();
  await calendar(page).waitFor({ state: "detached" });
  await month(page, "15 March").waitFor();

  await page.goBack();
  await month(page, "March").waitFor();
  await waitForSheetEntry(false);
  await page.goBack();
  await month(page, "January").waitFor();
  expect(await calendar(page).count()).toBe(0);
  await waitForSheetEntry(false);

  // After choosing only a month, back closes the sheet and keeps the month.
  await openCalendar(page, "January");
  await inCalendar(page, "Mar").click();
  await calendar(page).getByRole("grid", { name: "Or one day in March" }).waitFor();
  await waitForSheetEntry(true);
  await page.goBack();
  await calendar(page).waitFor({ state: "detached" });
  await month(page, "March").waitFor();
  expect(await readAddress(page)).toBe(`${PATH}?month=2027-03`);
  await waitForSheetEntry(false);
  await page.goBack();
  await month(page, "January").waitFor();
  await waitForSheetEntry(false);

  // Closing without a choice changes nothing and leaves nothing in the history.
  await openCalendar(page, "January");
  await waitForSheetEntry(true);
  await page.goBack();
  await calendar(page).waitFor({ state: "detached" });
  await month(page, "January").waitFor();
}, 30_000);

test.each([
  { search: "?month=2027-01", title: "January", chosen: "Jan", closes: false },
  { search: "?day=2027-01-16", title: "16 January", chosen: "Go to today", closes: true },
])(
  "choosing $chosen again adds no step for the back button",
  async (choice) => {
    const page = getPage();
    await page.setViewportSize(PHONE);
    await openExpenses(page, NOW, {}, choice.search);
    const readStep = () => page.evaluate(() => history.state.__TSR_index);
    const step = await readStep();
    await openCalendar(page, choice.title);
    await inCalendar(page, choice.chosen).click();
    if (!choice.closes) await page.keyboard.press("Escape");
    await calendar(page).waitFor({ state: "detached" });
    await page.waitForFunction(() => !history.state?.overlayDepth);
    expect(await readStep()).toBe(step);
  },
  30_000,
);

test.each([
  { search: "?day=2027-02-30", monthStartDay: 1 },
  { search: "?day=never", monthStartDay: 1 },
  // It belongs to a budget month that began in 1999.
  { search: "?day=2000-01-01", monthStartDay: 25 },
])("the wrong day $search shows the current month", async ({ search, monthStartDay }) => {
  const page = getPage();
  await openExpenses(page, "2027-01-10T12:00Z", { monthStartDay }, search);
  await month(page, "January 2027").waitFor();
});

test("the days end where the app accepts no more dates", async () => {
  const page = getPage();
  await openExpenses(page, NOW, {}, "?day=2000-01-01");
  await month(page, "1 January 2000").waitFor();
  expect(await button(page, "Previous day").isDisabled()).toBe(true);
  expect(await button(page, "Next day").isDisabled()).toBe(false);

  await page.goto(`${PATH}?month=2000-01`);
  await openCalendar(page, "January 2000");
  expect(await inCalendar(page, "Jan").isDisabled()).toBe(false);
  expect(await inCalendar(page, "Previous year").isDisabled()).toBe(true);
}, 30_000);

test("a month that reaches over the edge of the calendar cannot be chosen", async () => {
  const page = getPage();
  await openExpenses(page, NOW, { monthStartDay: 25 }, "?month=2000-02");
  await openCalendar(page, "February 2000");
  expect(await inCalendar(page, "Jan").isDisabled()).toBe(true);
  expect(await inCalendar(page, "Feb").isDisabled()).toBe(false);
});

test("the calendar is downloaded only when it is opened", async () => {
  const page = getPage();
  const downloads: string[] = [];
  page.on("request", (request) => downloads.push(request.url()));
  await openExpenses(page, NOW);
  await page.waitForLoadState("networkidle");
  expect(downloads.filter((address) => address.includes("day-grid"))).toEqual([]);
  await openCalendar(page, "January 2027");
  expect(downloads.some((address) => address.includes("day-grid"))).toBe(true);
});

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

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake in the calendar and a day in $colorScheme, $direction, and they fit",
  async ({ colorScheme, direction }) => {
    const page = getPage();
    await page.emulateMedia({ colorScheme });
    await openExpenses(page, NOW, {}, "?day=2027-01-15");
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const check = async (width: number) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    };
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      await check(width);
      await openCalendar(page, width < 768 ? "15 January" : "15 January 2027");
      await check(width);
      const panel = await calendar(page).evaluate((node) => node.scrollWidth - node.clientWidth);
      expect(panel).toBe(0);
      await page.keyboard.press("Escape");
      await calendar(page).waitFor({ state: "detached" });
    }
  },
  30_000,
);
