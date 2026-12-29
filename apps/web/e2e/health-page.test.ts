import { afterAll, beforeAll, expect, test } from "bun:test";
import { createTestServer } from "@cloudflare/test-server";
import { type Browser, chromium } from "playwright";

const server = createTestServer({ workers: [{ projectDir: `${import.meta.dir}/..` }] });
let browser: Browser;
let address: string;

beforeAll(async () => {
  address = (await server.listen()).url.href;
  await server
    .getWorker()
    .applyD1Migrations("DB", { dir: `${import.meta.dir}/../../api/migrations` });
  browser = await chromium.launch();
}, 30_000);
afterAll(async () => {
  await browser.close();
  await server.close();
});

test("the page says OK when the API and the database answer", async () => {
  const page = await browser.newPage();
  await page.goto(address);

  await page.getByText("The API says OK.").waitFor();
  expect(await page.title()).toBe("Squirrel");
}, 30_000);
