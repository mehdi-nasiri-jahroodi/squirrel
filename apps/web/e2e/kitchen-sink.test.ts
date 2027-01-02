import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();

function readBackground() {
  return getPage().evaluate(() => getComputedStyle(document.body).backgroundColor);
}

const LIGHT_PAGE = "rgb(247, 246, 253)";
const DARK_PAGE = "rgb(21, 20, 28)";

test("the theme follows the device until a person chooses one", async () => {
  const page = getPage();
  expect(await readBackground()).toBe(LIGHT_PAGE);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await readBackground()).toBe(DARK_PAGE);

  await page.getByRole("radio", { name: "Light" }).click();
  expect(await readBackground()).toBe(LIGHT_PAGE);
  await page.emulateMedia({ colorScheme: "light" });
  await page.getByRole("radio", { name: "Dark" }).click();
  expect(await readBackground()).toBe(DARK_PAGE);
}, 30_000);

test("only icons that point along the text turn around from right to left", async () => {
  const page = getPage();
  const readScale = (name: string) =>
    page
      .getByRole("listitem")
      .filter({ hasText: new RegExp(`^${name}$`) })
      .locator("svg")
      .evaluate((icon) => getComputedStyle(icon).scale);

  expect(await readScale("arrow_back")).toBe("none");
  await page.getByRole("radio", { name: "Right to left" }).click();
  expect(await readScale("arrow_back")).toBe("-1 1");
  expect(await readScale("chevron_left")).toBe("-1 1");
  expect(await readScale("chevron_right")).toBe("-1 1");
  expect(await readScale("search")).toBe("none");
}, 30_000);

test("an icon has a name for screen readers or is hidden from them", async () => {
  const page = getPage();
  expect(await page.getByRole("img", { name: "home, filled" }).count()).toBe(1);

  const hidden = page
    .getByRole("listitem")
    .filter({ hasText: /^home$/ })
    .locator("svg");
  expect(await hidden.getAttribute("aria-hidden")).toBe("true");
}, 30_000);

test("a filled icon has another drawing", async () => {
  const page = getPage();
  const outlined = page
    .getByRole("listitem")
    .filter({ hasText: /^home$/ })
    .locator("svg");
  const filled = page.getByRole("img", { name: "home, filled" });

  expect(await filled.innerHTML()).not.toBe(await outlined.innerHTML());
}, 30_000);

test.each([
  { theme: "Light", direction: "Left to right" },
  { theme: "Dark", direction: "Left to right" },
  { theme: "Light", direction: "Right to left" },
  { theme: "Dark", direction: "Right to left" },
])(
  "axe finds no mistake in $theme, $direction",
  async ({ theme, direction }) => {
    const page = getPage();
    await page.getByRole("radio", { name: theme }).click();
    await page.getByRole("radio", { name: direction }).click();
    // The calendars are loaded a moment later than the page.
    await page.getByRole("grid", { name: "Or one day in January" }).waitFor();
    await page.getByRole("grid", { name: "Budget month February" }).waitFor();

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  },
  30_000,
);

test("the page is not wider than a small phone", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
}, 30_000);

test("the menu shows one group, and a link to a component scrolls to it", async () => {
  const page = getPage();
  await page.getByRole("link", { name: "Inputs" }).click();
  await page.waitForFunction(() => document.querySelectorAll("h2").length === 1);
  expect(await page.getByRole("heading", { level: 2 }).textContent()).toBe("Inputs");

  await page.getByRole("link", { name: "RadioGroup" }).click();
  await page.waitForFunction(() => window.scrollY > 200);
  // The same place after a reload.
  await page.reload();
  await page.waitForFunction(() => window.scrollY > 200);
  expect(await page.getByRole("heading", { level: 2 }).textContent()).toBe("Inputs");
}, 30_000);
