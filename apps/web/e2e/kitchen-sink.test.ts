import { AxeBuilder } from "@axe-core/playwright";
import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";
import { type Browser, chromium, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";
import { pagePlugins } from "../vite-plugins.ts";

let server: ViteDevServer;
let browser: Browser;
let page: Page;

beforeAll(async () => {
  // Without Cloudflare: the kitchen sink needs no API. Port 0 takes any free one.
  server = await createServer({
    root: `${import.meta.dir}/..`,
    configFile: false,
    // Its own folder, so a running bun run dev is not disturbed.
    cacheDir: "node_modules/.vite-test",
    plugins: pagePlugins(),
    server: { port: 0 },
  });
  await server.listen();
  browser = await chromium.launch();
}, 30_000);
afterAll(async () => {
  await browser.close();
  await server.close();
});

beforeEach(async () => {
  const context = await browser.newContext({ colorScheme: "light" });
  page = await context.newPage();
  await page.goto(new URL("/dev/kitchen-sink", server.resolvedUrls?.local.at(0)).href);
  await page.getByRole("heading", { name: "Kitchen sink" }).waitFor();
}, 30_000);

function readBackground() {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

const LIGHT_PAGE = "rgb(250, 248, 244)";
const DARK_PAGE = "rgb(21, 20, 28)";

test("the theme follows the device until a person chooses one", async () => {
  expect(await readBackground()).toBe(LIGHT_PAGE);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await readBackground()).toBe(DARK_PAGE);

  await page.getByRole("radio", { name: "light" }).check();
  expect(await readBackground()).toBe(LIGHT_PAGE);
  await page.emulateMedia({ colorScheme: "light" });
  await page.getByRole("radio", { name: "dark" }).check();
  expect(await readBackground()).toBe(DARK_PAGE);
}, 30_000);

test("only icons that point along the text turn around from right to left", async () => {
  const readScale = (name: string) =>
    page
      .getByRole("listitem")
      .filter({ hasText: new RegExp(`^${name}$`) })
      .locator("svg")
      .evaluate((icon) => getComputedStyle(icon).scale);

  expect(await readScale("arrow_back")).toBe("none");
  await page.getByRole("radio", { name: "rtl" }).check();
  expect(await readScale("arrow_back")).toBe("-1 1");
  expect(await readScale("chevron_right")).toBe("-1 1");
  expect(await readScale("search")).toBe("none");
}, 30_000);

test("an icon has a name for screen readers or is hidden from them", async () => {
  expect(await page.getByRole("img", { name: "home, filled" }).count()).toBe(1);

  const hidden = page
    .getByRole("listitem")
    .filter({ hasText: /^home$/ })
    .locator("svg");
  expect(await hidden.getAttribute("aria-hidden")).toBe("true");
}, 30_000);

test("a filled icon has another drawing", async () => {
  const outlined = page
    .getByRole("listitem")
    .filter({ hasText: /^home$/ })
    .locator("svg");
  const filled = page.getByRole("img", { name: "home, filled" });

  expect(await filled.innerHTML()).not.toBe(await outlined.innerHTML());
}, 30_000);

test.each([
  { theme: "light", direction: "ltr" },
  { theme: "dark", direction: "ltr" },
  { theme: "light", direction: "rtl" },
  { theme: "dark", direction: "rtl" },
])(
  "axe finds no mistake in $theme, $direction",
  async ({ theme, direction }) => {
    await page.getByRole("radio", { name: theme }).check();
    await page.getByRole("radio", { name: direction }).check();

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  },
  30_000,
);

test("the page is not wider than a small phone", async () => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
}, 30_000);
