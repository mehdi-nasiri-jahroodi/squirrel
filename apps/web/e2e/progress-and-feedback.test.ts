import { expect, test } from "bun:test";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();

async function readBox(name: string, child = "") {
  const box = await getPage().locator(`[role=meter][aria-label="${name}"] ${child}`).boundingBox();
  if (!box) throw new Error(`${name} is not visible`);
  return box;
}

test("a progress bar fills to its value, never past its end, and shows small amounts", async () => {
  const bar = await readBox("Groceries");
  expect((await readBox("Groceries", "> :first-child")).width / bar.width).toBeCloseTo(0.7, 2);
  expect((await readBox("Car", "> :first-child")).width).toBeCloseTo(bar.width, 0);
  expect((await readBox("Gifts", "> :first-child")).width).toBe(6);
  // Only the mark.
  expect(await getPage().locator('[role=meter][aria-label="Pets"] > *').count()).toBe(1);
  // On the last day the mark stands at the end, not past it.
  const pets = await readBox("Pets");
  const mark = await readBox("Pets", "> :last-child");
  expect(mark.x + mark.width).toBeCloseTo(pets.x + pets.width, 1);
}, 30_000);

test("from right to left, a bar fills from the right and the mark moves too", async () => {
  const page = getPage();
  await page.getByRole("radio", { name: "Right to left" }).click();
  const bar = await readBox("Groceries");
  const fill = await readBox("Groceries", "> :first-child");
  const mark = await readBox("Groceries", "> :last-child");
  expect(fill.x + fill.width).toBeCloseTo(bar.x + bar.width, 0);
  const fromStart = bar.x + bar.width - (mark.x + mark.width);
  expect(fromStart / (bar.width - mark.width)).toBeCloseTo(16 / 31, 2);
}, 30_000);

test("a progress bar says its value in words", async () => {
  const bar = getPage().getByRole("meter", { name: "Groceries" });
  expect(await bar.getAttribute("aria-valuetext")).toBe("€420 of €600");
  expect(await bar.getAttribute("aria-valuenow")).toBe("70");
}, 30_000);

test("every part of the wavy bar can be seen, and together they fill it", async () => {
  const page = getPage();
  const readWidths = (name: string) =>
    page
      .getByRole("img", { name, exact: true })
      .evaluate((bar) => [
        bar.getBoundingClientRect().width,
        ...[...bar.children].map((part) => part.getBoundingClientRect().width),
      ]);

  const [total = 0, spent = 0, used = 0, saved = 0] = await readWidths("€10 of savings used");
  expect(used).toBeCloseTo(6, 1);
  expect(spent + used + saved + 2).toBeCloseTo(total, 0);
  expect(spent / saved).toBeCloseTo(2500 / 490, 0);
  expect((await readWidths("Nothing entered yet")).length).toBe(2);
}, 30_000);

test("the wave is drawn again when the window changes, and does not leave its part", async () => {
  const page = getPage();
  const bar = page.getByRole("img", { name: "Middle of the month" });
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 });
    // The drawing follows a moment after the window.
    await page.waitForFunction(() => {
      const svg = document.querySelector('[aria-label="Middle of the month"] svg');
      return svg?.getAttribute("width") === `${svg?.parentElement?.clientWidth}`;
    });
    const { line, part } = await bar.evaluate((element) => ({
      line: element.querySelector("polyline")?.getBoundingClientRect().width ?? 0,
      part: element.firstElementChild?.getBoundingClientRect().width ?? 0,
    }));
    expect(Math.abs(line + 3.5 - part)).toBeLessThan(1.5);
  }
}, 30_000);

test("the wave ends in the middle, level with the part after it", async () => {
  const ends = await getPage()
    .locator("[role=img] polyline")
    .evaluateAll((lines) =>
      lines.map((line) => {
        const [x, y] = (line.getAttribute("points") ?? "").split(" ").at(-1)?.split(",") ?? [];
        return { y, toEdge: Number(line.parentElement?.getAttribute("width")) - Number(x) };
      }),
    );
  // Three with a part after them, cut straight at the edge, and one alone with a round end.
  expect(ends).toEqual([
    { y: "5.50", toEdge: 0 },
    { y: "5.50", toEdge: 0 },
    { y: "5.50", toEdge: 0 },
    { y: "5.50", toEdge: 3.5 },
  ]);
}, 30_000);

test("the colors say what a part or a budget means", async () => {
  const readFill = (selector: string) =>
    getPage()
      .locator(selector)
      .evaluate((element) => getComputedStyle(element).backgroundColor);

  expect(await readFill('[aria-label="Dining out"] > :first-child')).toBe("rgb(63, 61, 158)");
  expect(await readFill('[aria-label="Groceries"] > :first-child')).toBe("rgb(143, 83, 0)");
  expect(await readFill('[aria-label="Car"] > :first-child')).toBe("rgb(198, 47, 47)");
  const month = '[aria-label="€480 of savings used"]';
  expect(await readFill(`${month} > :nth-child(2)`)).toBe("rgb(255, 227, 184)");
  expect(await readFill(`${month} > :nth-child(3)`)).toBe("rgb(180, 245, 232)");
}, 30_000);

test("the wave is really a wave, and starts from the right in right to left", async () => {
  const page = getPage();
  const svg = page.getByRole("img", { name: "Middle of the month" }).locator("svg");
  // Without the thickness of the line, which a box from Playwright would include.
  const height = await svg
    .locator("polyline")
    .evaluate((line) => line.getBoundingClientRect().height);
  expect(height).toBeGreaterThan(3.5);
  expect(await svg.evaluate((element) => getComputedStyle(element).scale)).toBe("none");
  await page.getByRole("radio", { name: "Right to left" }).click();
  expect(await svg.evaluate((element) => getComputedStyle(element).scale)).toBe("-1 1");
}, 30_000);

test("the wave moves with its bar in a box that scrolls", async () => {
  const bar = getPage().getByRole("img", { name: "Middle of the month" });
  const distances = await bar.evaluate((element) => {
    const box = element.parentElement;
    const svg = element.querySelector("svg");
    if (!box || !svg) throw new Error("The bar has no wave");
    const measure = () => svg.getBoundingClientRect().y - element.getBoundingClientRect().y;
    box.style.cssText = "display: block; height: 40px; overflow: auto; padding-bottom: 300px";
    const before = measure();
    box.scrollTop = 20;
    return { before, after: measure(), scrolled: box.scrollTop };
  });
  expect(distances.scrolled).toBe(20);
  expect(distances.after).toBeCloseTo(distances.before, 1);
}, 30_000);

test("a banner can be hidden and says which one", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Hide Savings target" }).click();
  await page.getByRole("button", { name: "Show the banner again" }).waitFor();
}, 30_000);

test("long words stay inside an empty page and an error on a phone", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 360, height: 740 });
  for (const text of ["No expenses in January", "The expenses could not be loaded."]) {
    const fits = await page.getByText(text).evaluate((element) => {
      element.textContent = "Rindfleischetikettierung".repeat(3);
      return element.getBoundingClientRect().width <= 328;
    });
    expect(fits).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
}, 30_000);

test("an error is announced, and again when trying again fails", async () => {
  const page = getPage();
  const error = page.getByRole("alert").filter({ hasText: "The expenses could not be loaded." });
  const text = error.locator("span");
  const retry = page.getByRole("button", { name: "Try again" });
  expect(await text.getAttribute("aria-hidden")).toBe("false");

  await retry.click();
  expect(await retry.getAttribute("aria-busy")).toBe("true");
  expect(await text.getAttribute("aria-hidden")).toBe("true");
  await page.locator('[role=alert] span[aria-hidden="false"]').first().waitFor();
  expect(await retry.getAttribute("aria-busy")).toBeNull();
}, 30_000);

test("a skeleton says that something loads, and stands still with reduced motion", async () => {
  const page = getPage();
  // Only in its own part: a calendar above shows one too, until it is loaded.
  const skeleton = page
    .locator("[id='feedback/skeleton']")
    .getByRole("status")
    .filter({ hasText: /^Loading$/ })
    .first();
  const readMotion = () =>
    skeleton
      .locator("> [aria-hidden]")
      .evaluate((element) => getComputedStyle(element).animationName);
  expect(await readMotion()).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await readMotion()).toBe("pulse");
}, 30_000);
