import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { openApp } from "./open-app.ts";
import { button, field, fillRegister, hasFocus, PASSWORD } from "./sign-in-page.ts";

// Whole visits with the real API. All of them count as one caller, with 10 requests a minute to
// /api/auth and 30 others without a sign-in. Near a limit, start another file: it has its own server.
const getPage = openApp();

const readPath = (page: Page) => page.evaluate(() => location.pathname + location.search);
const comeBack = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange", { bubbles: true })));

async function open(path: string) {
  const page = getPage();
  await page.goto(path);
  await button(page, "Continue with Google").waitFor();
  return page;
}

const signedInAs = (name: string) =>
  JSON.stringify({ id: name.toLowerCase(), name: `${name} Example`, household: null });

test("a person registers, stays signed in, signs out, and signs in again", async () => {
  const page = await open("/");
  expect(await readPath(page)).toBe("/sign-in");
  await page.getByRole("link", { name: "Create an account" }).click();
  await fillRegister(page, "alex@example.com");
  await button(page, "Create account").click();

  await page.getByRole("heading", { name: "Alex Example" }).waitFor();
  expect(await readPath(page)).toBe("/");
  await page.goto("/register");
  await page.getByRole("heading", { name: "Alex Example" }).waitFor();
  expect(await readPath(page)).toBe("/");

  await button(page, "Sign out").click();
  await button(page, "Sign in").waitFor();
  await page.goBack();
  await button(page, "Sign in").waitFor();
  expect(await page.getByText("Alex Example").count()).toBe(0);

  await open("/");
  await field(page, "Email").fill("alex@example.com");
  await field(page, "Password").fill(PASSWORD);
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { name: "Alex Example" }).waitFor();
}, 30_000);

test("registering works with only the keyboard", async () => {
  const page = await open("/register");
  await button(page, "Continue with Google").focus();
  for (const text of ["Kim Example", "kim@example.com", PASSWORD]) {
    await page.keyboard.press("Tab");
    await page.keyboard.type(text);
  }
  // Over the button that shows the password.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press("Enter");

  await page.getByRole("heading", { name: "Kim Example" }).waitFor();
}, 30_000);

test("coming back to the window asks again who is signed in, and keeps what was typed", async () => {
  const page = getPage();
  await page.clock.install();
  await open("/sign-in");
  await field(page, "Email").fill("half-typed");

  const answer = page.waitForResponse("**/api/me");
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true })),
  );
  await (await answer).finished();
  await page.clock.runFor(1000);

  expect(await field(page, "Email").inputValue()).toBe("half-typed");
}, 30_000);

test("when the app cannot load, it says so and can try again", async () => {
  const page = getPage();
  await page.clock.install();
  await page.route("**/api/me", (route) => route.abort());
  await page.goto("/");
  await page.getByText("Loading", { exact: true }).waitFor({ state: "attached" });
  // It tries three more times by itself first.
  const problem = page.getByText("Squirrel could not be loaded.");
  for (let count = 0; count < 20 && !(await problem.isVisible()); count += 1) {
    await page.clock.runFor(2000);
  }
  await problem.waitFor();

  await page.unroute("**/api/me");
  const sending = Promise.withResolvers<void>();
  await page.route("**/api/me", async (route) => {
    await sending.promise;
    await route.continue();
  });
  await button(page, "Try again").click();
  await page.locator("button[aria-busy=true]").waitFor();
  expect(await hasFocus(button(page, "Try again"))).toBe(true);
  sending.resolve();
  await button(page, "Sign in").waitFor();
}, 30_000);

test("an unknown address, also the one of the kitchen sink, leads to a page that says so", async () => {
  const page = getPage();
  for (const path of ["/nowhere", "/dev/kitchen-sink"]) {
    await page.goto(path);
    await page.getByRole("heading", { name: "Page not found" }).waitFor();
  }
  await page.getByRole("link", { name: "Go to the start" }).click();
  await button(page, "Sign in").waitFor();
}, 30_000);

test("each new page has a title and takes the focus, but not the first one", async () => {
  const page = await open("/sign-in");
  expect(await page.title()).toBe("Sign in · Squirrel");
  expect(await hasFocus(page.locator("body"))).toBe(true);

  await page.getByRole("link", { name: "Create an account" }).click();
  await button(page, "Create account").waitFor();
  expect(await page.title()).toBe("Create account · Squirrel");
  expect(await hasFocus(page.getByRole("main", { name: "Create account" }))).toBe(true);
}, 30_000);

test("a tab notices when another tab signed in someone else", async () => {
  const page = getPage();
  let person = signedInAs("Alex");
  await page.route("**/api/me", (route) => route.fulfill({ body: person }));
  await page.goto("/");
  await page.getByRole("heading", { name: "Alex Example" }).waitFor();

  person = signedInAs("Robin");
  await comeBack(page);
  await page.getByRole("heading", { name: "Robin Example" }).waitFor();
}, 30_000);

test("a sign-out that fails is said, and the person stays signed in", async () => {
  const page = getPage();
  await page.route("**/api/me", (route) => route.fulfill({ body: signedInAs("Alex") }));
  await page.route("**/api/auth/sign-out", (route) => route.fulfill({ status: 500 }));
  await page.goto("/");
  await button(page, "Sign out").click();

  await page.getByRole("listitem").filter({ hasText: "Something went wrong." }).waitFor();
  await page.getByRole("heading", { name: "Alex Example" }).waitFor();
}, 30_000);

test("after being led to another page, the back button goes where the person came from", async () => {
  const page = getPage();
  await page.goto("/nowhere");
  await page.getByRole("link", { name: "Go to the start" }).click();
  await button(page, "Sign in").waitFor();
  await page.goBack();
  await page.getByRole("heading", { name: "Page not found" }).waitFor();

  await page.route("**/api/me", (route) => route.fulfill({ body: signedInAs("Alex") }));
  await page.goto("/nowhere");
  await page.goto("/sign-in");
  await page.getByRole("heading", { name: "Alex Example" }).waitFor();
  await page.goBack();
  await page.getByRole("heading", { name: "Page not found" }).waitFor();
}, 30_000);
