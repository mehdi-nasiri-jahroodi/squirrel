import { afterAll, beforeAll, beforeEach } from "bun:test";
import { createApiServer, migrateDatabase, TEST_SETTINGS } from "@squirrel/api/testing";
import { type Browser, type BrowserContext, chromium, type Page } from "playwright";

const VISITOR = {
  baseURL: TEST_SETTINGS.APP_URL,
  colorScheme: "light",
  reducedMotion: "reduce",
  // The same on every computer, and a place for which setup suggests no currency.
  timezoneId: "Asia/Tehran",
} as const;

// Another person with their own browser, who shares nothing with the first one but the server.
export async function openSecondBrowser(first: Page) {
  const context = await first.context().browser()?.newContext(VISITOR);
  if (!context) throw new Error("The first page has no browser");
  context.setDefaultTimeout(5000);
  return context.newPage();
}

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
    context = await browser.newContext(VISITOR);
    context.setDefaultTimeout(5000);
    page = await context.newPage();
  }, 30_000);

  return () => page;
}
