import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Locator, Page } from "playwright";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();
const PHONE = { width: 360, height: 740 };
const DATE_FIELD = "Day of the expense";

// The name a screen reader says for the day with the focus.
function readFocusedDay(page: Page) {
  return page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
}

async function waitForFocusedDay(page: Page, day: string) {
  await page.waitForFunction(
    (name) => document.activeElement?.getAttribute("aria-label") === name,
    day,
  );
}

async function openDateField(page: Page) {
  await page.getByRole("button", { name: DATE_FIELD }).click();
  const calendar = page.getByRole("dialog", { name: DATE_FIELD });
  await calendar.getByRole("grid").waitFor();
  return calendar;
}

const findDay = (calendar: Locator | Page, name: string) =>
  calendar.getByRole("button", { name, exact: true });

test("the calendar is downloaded only when a date field is opened", async () => {
  // A page of its own: the first one shows every calendar, and its late requests would count too.
  const page = await getPage().context().newPage();
  const downloads: string[] = [];
  page.on("request", (request) => downloads.push(request.url()));
  const isCalendar = (address: string) => /calendars\/day-grid|daypicker/.test(address);

  await page.goto(getPage().url().replace("#all", "#inputs"));
  await page.getByRole("button", { name: DATE_FIELD }).waitFor();
  await page.waitForLoadState("networkidle");
  expect(downloads.filter(isCalendar)).toEqual([]);

  await openDateField(page);
  expect(downloads.some(isCalendar)).toBe(true);
}, 30_000);

test("after a failed download, trying again shows the calendar", async () => {
  const page = getPage();
  await page.goto(page.url().replace("#all", "#inputs"));
  await page.route(/calendars\/day-grid/, (route) => route.abort());
  await page.reload();
  await page.getByRole("button", { name: DATE_FIELD }).click();
  const calendar = page.getByRole("dialog", { name: DATE_FIELD });
  await calendar.getByText("The calendar could not be loaded.").waitFor();

  await page.unroute(/calendars\/day-grid/);
  await calendar.getByRole("button", { name: "Try again" }).click();
  await calendar.getByRole("grid", { name: "January 2027" }).waitFor();
}, 30_000);

test("when the file is gone after a deploy, the calendar suggests a reload", async () => {
  const page = getPage();
  await page.goto(page.url().replace("#all", "#inputs"));
  // What the live app answers for a file it does not have: its start page.
  await page.route(/calendars\/day-grid/, (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  await page.reload();
  await page.getByRole("button", { name: DATE_FIELD }).click();
  const calendar = page.getByRole("dialog", { name: DATE_FIELD });
  await calendar.getByText("The calendar could not be loaded.").waitFor();
  expect(await calendar.getByText("reload the page").count()).toBe(0);

  await calendar.getByRole("button", { name: "Try again" }).click();
  await calendar.getByText("reload the page").waitFor();
}, 30_000);

test("choosing a day closes the calendar, and the field shows the day", async () => {
  const page = getPage();
  const field = page.getByRole("button", { name: DATE_FIELD });
  expect(await field.textContent()).toBe("Today");

  const calendar = await openDateField(page);
  await findDay(calendar, "Friday 15 January").click();
  await calendar.waitFor({ state: "detached" });
  expect(await field.textContent()).toBe("15 Jan");
  // The form is told once, and only now.
  await page.getByText("Opened and left: 1").waitFor();
  // Another year is named, or it could be mistaken for this one.
  expect(await page.getByRole("button", { name: "Last paid" }).textContent()).toBe("31 Dec 2026");
}, 30_000);

test("a date field works with the keyboard alone, also into the next month", async () => {
  const page = getPage();
  await page.getByRole("button", { name: DATE_FIELD }).focus();
  await page.keyboard.press("Enter");
  // It starts on the chosen day.
  await waitForFocusedDay(page, "Saturday 16 January");

  await page.keyboard.press("ArrowDown");
  await waitForFocusedDay(page, "Saturday 23 January");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await waitForFocusedDay(page, "Saturday 6 February");
  await page.getByRole("grid", { name: "February 2027" }).last().waitFor();

  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  const field = page.getByRole("button", { name: DATE_FIELD });
  expect(await field.textContent()).toBe("6 Feb");
  await page.waitForFunction(() => document.activeElement?.textContent === "6 Feb");
}, 30_000);

test("from right to left, the left arrow key goes to the next day", async () => {
  const page = getPage();
  await page.getByRole("radio", { name: "Right to left" }).click();
  await openDateField(page);
  await waitForFocusedDay(page, "Saturday 16 January");
  await page.keyboard.press("ArrowLeft");
  await waitForFocusedDay(page, "Sunday 17 January");
}, 30_000);

test("a budget month stands in one grid, and the arrow keys stay inside it", async () => {
  const page = getPage();
  const grid = page.getByRole("grid", { name: "Budget month February" });
  const days = grid.getByRole("button");
  await days.first().waitFor();
  expect(await days.count()).toBe(31);
  expect(await days.first().getAttribute("aria-label")).toBe("Monday 25 January");
  expect(await days.last().getAttribute("aria-label")).toBe("Wednesday 24 February");

  await findDay(page, "Sunday 31 January").last().focus();
  await page.keyboard.press("ArrowRight");
  await waitForFocusedDay(page, "Monday 1 February");

  await days.last().focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  expect(await readFocusedDay(page)).toBe("Wednesday 24 February");
  expect(await days.count()).toBe(31);

  await page.keyboard.press("Enter");
  expect(await days.last().getAttribute("aria-pressed")).toBe("true");
}, 30_000);

test("a day says that it is today, chosen or has expenses", async () => {
  const page = getPage();
  const grid = page.getByRole("grid", { name: "Or one day in January" });
  const today = findDay(page, "Saturday 16 January, has expenses");
  await grid.waitFor();
  expect(await today.getAttribute("aria-current")).toBe("date");
  expect(await today.getAttribute("aria-pressed")).toBe("false");

  await today.click();
  expect(await today.getAttribute("aria-pressed")).toBe("true");
  expect(await grid.getByRole("button", { name: "Sunday 17 January", exact: true }).count()).toBe(
    1,
  );
}, 30_000);

test("another year changes the months but not the chosen one", async () => {
  const page = getPage();
  const months = page.getByRole("group", { name: "2027" }).first();
  expect(await months.getByRole("button", { pressed: true }).textContent()).toBe("Jan");
  await months.getByRole("button", { name: "Previous year" }).click();

  const before = page.getByRole("group", { name: "2026" });
  await before.waitFor();
  expect(await before.getByRole("button", { pressed: true }).count()).toBe(0);
  await before.getByRole("button", { name: "Feb" }).click();
  expect(await before.getByRole("button", { pressed: true }).textContent()).toBe("Feb");
  const grid = page.getByRole("grid", { name: "Or one day in February" });
  await grid.waitFor();
  expect(await grid.getByRole("button").count()).toBe(28);
}, 30_000);

test("the calendars end where the app accepts no more dates", async () => {
  const page = getPage();
  const earlier = page.getByRole("button", { name: "Previous year" }).first();
  for (let year = 2027; year > 2000; year -= 1) await earlier.click();
  await page.getByRole("group", { name: "2000" }).waitFor();
  expect(await earlier.isDisabled()).toBe(true);

  const calendar = await openDateField(page);
  await waitForFocusedDay(page, "Saturday 16 January");
  for (let year = 2027; year >= 2000; year -= 1) await page.keyboard.press("Shift+PageUp");
  await calendar.getByRole("grid", { name: "January 2000" }).waitFor();
  expect(await calendar.getByRole("button", { name: "Previous month" }).isDisabled()).toBe(true);
}, 30_000);

// In Santiago, 5 September 2027 has no midnight: the clock goes from 23:59 to 1:00.
test.each(["Pacific/Kiritimati", "Pacific/Pago_Pago", "America/Santiago"])(
  "on a device in %s, no day moves",
  async (timezoneId) => {
    const browser = getPage().context().browser();
    if (!browser) throw new Error("The browser is closed");
    const context = await browser.newContext({ timezoneId, reducedMotion: "reduce" });
    context.setDefaultTimeout(5000);
    try {
      const page = await context.newPage();
      await page.goto(getPage().url());
      const calendar = await openDateField(page);
      for (let month = 1; month < 9; month += 1) {
        await calendar.getByRole("button", { name: "Next month" }).click();
      }
      const grid = calendar.getByRole("grid", { name: "September 2027" });
      await grid.waitFor();
      const days = await grid.getByRole("button").allTextContents();
      expect(days).toEqual(Array.from({ length: 30 }, (_, index) => String(index + 1)));

      await findDay(calendar, "Sunday 5 September").click();
      await calendar.waitFor({ state: "detached" });
      const field = page.getByRole("button", { name: DATE_FIELD });
      expect(await field.textContent()).toMatch(/^5 Sept?$/);
    } finally {
      await context.close();
    }
  },
  30_000,
);

test.each(
  ["Light", "Dark"].flatMap((theme) => [
    { theme, width: PHONE.width },
    { theme, width: 1280 },
  ]),
)(
  "a date field in $theme, $width wide: axe finds no mistake, and every day fits a finger",
  async ({ theme, width }) => {
    const page = getPage();
    await page.setViewportSize({ width, height: PHONE.height });
    await page.getByRole("radio", { name: theme }).click();
    await page.getByRole("radio", { name: "Right to left" }).click();
    const calendar = await openDateField(page);

    const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);

    const tooSmall = await calendar.getByRole("button").evaluateAll((buttons) =>
      buttons.flatMap((button) => {
        const { width: wide, height: high } = button.getBoundingClientRect();
        return wide < 44 || high < 44 ? [button.ariaLabel] : [];
      }),
    );
    expect(tooSmall).toEqual([]);
  },
  30_000,
);
