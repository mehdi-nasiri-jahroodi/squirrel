import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Locator } from "playwright";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();

const PHONE = { width: 360, height: 740 };
const WEB = { width: 1280, height: 800 };

async function readEdges(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("The element is not visible");
  return { top: box.y, bottom: box.y + box.height };
}

async function openSample(size: { width: number; height: number }, search = "") {
  const page = getPage();
  await page.setViewportSize(size);
  await page.goto(new URL(`/dev/kitchen-sink/page${search}`, page.url()).href);
  await page.getByRole("heading", { level: 1 }).waitFor();
  return page;
}

test("a phone has the bar at the bottom, a wide window the bar at the top", async () => {
  const page = await openSample(PHONE);
  const links = page.getByRole("navigation", { name: "Main" }).getByRole("link");
  expect(await links.allInnerTexts()).toEqual(["Month", "Expenses", "Budgets"]);
  await page.setViewportSize(WEB);
  expect(await links.allInnerTexts()).toEqual([
    "Month",
    "Expenses",
    "Budgets",
    "Recurring",
    "Report",
  ]);
}, 30_000);

test("the bottom bar shows the whole name of the open page, and only that one", async () => {
  const page = await openSample(PHONE);
  for (const name of ["Expenses", "Budgets", "Month"]) {
    const link = page.getByRole("link", { name, exact: true });
    await link.click();
    expect(await link.getAttribute("aria-current")).toBe("page");
    expect(await page.locator("[aria-current=page]:visible").count()).toBe(1);
    const label = link.getByText(name);
    expect(await label.evaluate((text) => text.scrollWidth <= text.clientWidth)).toBe(true);
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
}, 30_000);

test("the bottom bar stays in view and does not hide the last row", async () => {
  const page = await openSample(PHONE);
  const add = page.getByRole("button", { name: "Add expense" });
  const before = await readEdges(add);
  await page.evaluate(() => window.scrollTo(0, 100));
  expect((await readEdges(add)).top).toBeCloseTo(before.top, 0);
  expect(before.bottom).toBeLessThanOrEqual(PHONE.height);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const lastRow = page.getByRole("listitem").filter({ hasText: "Expense 8" });
  expect((await readEdges(lastRow)).bottom).toBeLessThanOrEqual((await readEdges(add)).top);
}, 30_000);

test("the panel stands beside the content in a wide window and above it in a narrow one", async () => {
  for (const search of ["", "?sign-in"]) {
    const page = await openSample(WEB, search);
    const panel = page.locator(".bg-brand.p-6");
    const content = page.getByRole("heading", { level: 2 });
    const readBoxes = async () => {
      const [first, second] = [await panel.boundingBox(), await content.boundingBox()];
      if (!first || !second) throw new Error("The panel or the content is not visible");
      return { first, second };
    };

    const wide = await readBoxes();
    expect(wide.first.x + wide.first.width).toBeLessThan(wide.second.x);
    await page.setViewportSize(PHONE);
    const narrow = await readBoxes();
    expect(narrow.first.y + narrow.first.height).toBeLessThan(narrow.second.y);
  }
}, 30_000);

test("the title says whether its choice is open, and back goes back", async () => {
  const page = await openSample(PHONE);
  const title = page.getByRole("button", { name: "January 2027" });
  expect(await title.getAttribute("aria-expanded")).toBe("false");
  await title.click();
  expect(await title.getAttribute("aria-expanded")).toBe("true");

  await page.getByRole("link", { name: "Budgets" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await title.waitFor();
}, 30_000);

test.each([
  { search: "", colorScheme: "light" },
  { search: "", colorScheme: "dark" },
  { search: "?sign-in", colorScheme: "light" },
  { search: "?sign-in", colorScheme: "dark" },
] as const)(
  "axe finds no mistake on the sample page $search in $colorScheme, and it fits",
  async ({ search, colorScheme }) => {
    const page = await openSample(PHONE, search);
    await page.emulateMedia({ colorScheme });
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    }
  },
  30_000,
);

test("the frames of the kitchen sink follow its theme and direction", async () => {
  const page = getPage();
  await page.setViewportSize(WEB);
  await page.getByRole("link", { name: "Frame and forms" }).click();
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.getByRole("radio", { name: "Right to left" }).click();
  const inner = page.frameLocator('iframe[title="The app frame on a phone"]').locator("html");
  await inner.getByRole("heading", { level: 1 }).waitFor();
  expect(await inner.getAttribute("dir")).toBe("rtl");
  expect(await inner.getAttribute("data-theme")).toBe("dark");
  await page.getByRole("radio", { name: "Left to right" }).click();
  await page.waitForFunction(
    () => document.querySelector("iframe")?.contentDocument?.documentElement.dir === "ltr",
  );
}, 30_000);

test("More opens a panel over the page, and leaves the page as it was when closed", async () => {
  const page = await openSample(PHONE);
  const more = page.getByRole("button", { name: "More", exact: true });
  await more.click();
  const panel = page.getByRole("dialog", { name: "More" });
  await panel.waitFor();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  await page.getByRole("heading", { level: 1, name: "January 2027" }).waitFor();
  expect(await more.getAttribute("aria-current")).toBeNull();
}, 30_000);

test("a page chosen in More opens, and More shows that it is one of its pages", async () => {
  const page = await openSample(PHONE);
  const more = page.getByRole("button", { name: "More", exact: true });
  for (const name of ["Report", "Categories"]) {
    await more.click();
    await page.getByRole("dialog", { name: "More" }).getByRole("button", { name }).click();
    await page.getByRole("heading", { level: 1, name }).waitFor();
    await page.getByRole("dialog", { name: "More" }).waitFor({ state: "detached" });
    expect(await more.getAttribute("aria-current")).toBe("page");
    expect(await page.locator("[aria-current=page]:visible").count()).toBe(1);
  }
}, 30_000);

test("the add button of both bars opens the form", async () => {
  for (const size of [PHONE, WEB]) {
    const page = await openSample(size);
    await page.getByRole("button", { name: "Add expense" }).click();
    await page.getByRole("dialog", { name: "Add expense" }).waitFor();
  }
}, 30_000);

test("everything in the bars is at least 44 px high and wide", async () => {
  for (const size of [PHONE, WEB]) {
    const page = await openSample(size);
    const bars = page.locator("header, [data-floating-bar]").locator("a:visible, button:visible");
    expect(await bars.count()).toBeGreaterThan(4);
    for (const { width, height } of await bars.evaluateAll((controls) =>
      controls.map((control) => control.getBoundingClientRect().toJSON()),
    )) {
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    }
  }
}, 30_000);

test("the bottom bar fills the icon of the open page and says that More opens a panel", async () => {
  const page = await openSample(PHONE);
  const month = page.getByRole("link", { name: "Month" }).locator("svg");
  const filled = await month.innerHTML();
  await page.getByRole("link", { name: "Budgets" }).click();
  expect(await month.innerHTML()).not.toBe(filled);
  const more = page.getByRole("button", { name: "More", exact: true });
  expect(await more.getAttribute("aria-haspopup")).toBe("dialog");
}, 30_000);

test("the floating bar never hides the row with the focus", async () => {
  const page = await openSample(PHONE);
  const bar = page.locator("[data-floating-bar]");
  for (let count = 0; count < 10; count += 1) {
    await page.keyboard.press("Tab");
    const focused = page.locator("main :focus");
    if ((await focused.count()) === 0) break;
    expect((await readEdges(focused)).bottom).toBeLessThanOrEqual((await readEdges(bar)).top);
  }
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
}, 30_000);

test("the top bar is one row from 1024 px, also with a long name, and two below", async () => {
  const page = await openSample({ width: 1024, height: 740 });
  const name = page.getByText("Our home", { exact: true });
  await name.waitFor();
  const link = page.getByRole("link", { name: "Report" });
  await name.evaluate((element) => {
    element.textContent = "The home by the lake ".repeat(4);
  });
  const add = page.getByRole("button", { name: "Add expense" });
  expect((await readEdges(link)).top).toBeLessThan((await readEdges(add)).bottom);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1024);

  await page.setViewportSize({ width: 1000, height: 740 });
  expect((await readEdges(link)).top).toBeGreaterThanOrEqual((await readEdges(add)).bottom);
}, 30_000);

test("a long page title keeps its width, and the actions move below it", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  const title = page.getByRole("heading", { level: 1, name: "Categories" });
  await title.evaluate((element) => {
    element.textContent = "Lebensversicherungsbeiträge";
  });
  const long = page.getByRole("heading", { level: 1, name: "Lebensversicherungsbeiträge" });
  const action = page.getByRole("button", { name: "Add a category" });
  expect((await readEdges(action)).top).toBeGreaterThanOrEqual((await readEdges(long)).bottom);
}, 30_000);
