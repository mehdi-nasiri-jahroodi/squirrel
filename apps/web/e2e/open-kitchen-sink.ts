import { afterAll, beforeAll, beforeEach } from "bun:test";
import { type Browser, type BrowserContext, chromium, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";
import { pagePlugins } from "../vite-plugins.ts";

// Gives every test of the file a fresh kitchen sink. Call it once, at the top.
export function openKitchenSink() {
  let server: ViteDevServer;
  let browser: Browser;
  let context: BrowserContext;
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
    await context?.close();
    // Without motion, no test measures a color or a place halfway through a change.
    context = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce" });
    // A test that waits for something missing fails fast and does not stop the next ones.
    context.setDefaultTimeout(5000);
    page = await context.newPage();
    await page.goto(new URL("/dev/kitchen-sink#all", server.resolvedUrls?.local.at(0)).href);
    await page.getByRole("heading", { name: "Kitchen sink" }).waitFor();
  }, 30_000);

  return () => page;
}
