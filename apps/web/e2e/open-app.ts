import { afterAll, beforeAll, beforeEach } from "bun:test";
import { createApiServer, migrateDatabase, TEST_SETTINGS } from "@squirrel/api/testing";
import { type Browser, type BrowserContext, chromium, type Page } from "playwright";

// Gives every test of the file the built app in a fresh browser. All of them share one database.
export function openApp() {
  const server = createApiServer();
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;

  beforeAll(async () => {
    const { url } = await server.listen();
    await migrateDatabase(server);
    // The API accepts changes only from its own address, which has no port in tests.
    browser = await chromium.launch({
      args: [`--host-resolver-rules=MAP localhost:80 ${url.hostname}:${url.port}`],
    });
  }, 30_000);
  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  beforeEach(async () => {
    await context?.close();
    context = await browser.newContext({
      baseURL: TEST_SETTINGS.APP_URL,
      colorScheme: "light",
      reducedMotion: "reduce",
      // The same on every computer, and a place for which setup suggests no currency.
      timezoneId: "Asia/Tehran",
    });
    context.setDefaultTimeout(5000);
    page = await context.newPage();
  }, 30_000);

  return () => page;
}
