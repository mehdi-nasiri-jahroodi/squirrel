import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { openApp } from "./open-app.ts";
import { button, field, fillRegister, hasFocus, PASSWORD } from "./sign-in-page.ts";

// Both pages and their forms. Whole visits are in visit.test.ts.
const getPage = openApp();

const PAGES = ["/sign-in", "/register"];

async function open(path: string) {
  const page = getPage();
  // Invented, because only 30 requests a minute are allowed without a sign-in.
  const signedOut = JSON.stringify({ code: "not_signed_in", requestId: "a1b2" });
  await page.route("**/api/me", (route) => route.fulfill({ status: 401, body: signedOut }));
  await page.goto(path);
  await button(page, "Continue with Google").waitFor();
  return page;
}

const answerWith = (page: Page, path: string, status: number, body: string) =>
  page.route(`**/api/auth/${path}`, (route) => route.fulfill({ status, body }));

test("a taken email address is said at its field and leaves with another address", async () => {
  const page = await open("/register");
  const answer = JSON.stringify({ code: "email_taken", requestId: "a1b2" });
  await answerWith(page, "register", 409, answer);
  await fillRegister(page, "taken@example.com");
  await button(page, "Create account").click();

  const error = page.getByText("This email already has a login.");
  await error.waitFor();
  expect(await hasFocus(field(page, "Email"))).toBe(true);
  expect(await field(page, "Password").inputValue()).toBe(PASSWORD);

  await field(page, "Email").fill("free@example.com");
  await error.waitFor({ state: "detached" });

  // Free again in the meantime, so a new try starts without the error.
  await field(page, "Email").fill("taken@example.com");
  await error.waitFor();
  await page.unroute("**/api/auth/register");
  const sending = Promise.withResolvers<void>();
  await page.route("**/api/auth/register", async (route) => {
    await sending.promise;
    await route.fulfill({ status: 503 });
  });
  await button(page, "Create account").click();
  await error.waitFor({ state: "detached" });
  sending.resolve();
  await page.getByText("Signing in is busy right now.").waitFor();
}, 30_000);

test("a taken email address is also said when another one was typed while waiting", async () => {
  const page = await open("/register");
  const sending = Promise.withResolvers<void>();
  await page.route("**/api/auth/register", async (route) => {
    await sending.promise;
    await route.fulfill({
      status: 409,
      body: JSON.stringify({ code: "email_taken", requestId: "a1b2" }),
    });
  });
  await fillRegister(page, "taken@example.com");
  await button(page, "Create account").click();
  await field(page, "Email").fill("other@example.com");
  sending.resolve();

  await page.getByRole("alert").getByText("This email already has a login.").waitFor();
}, 30_000);

test("a failure is said even if a field was emptied while waiting", async () => {
  const page = await open("/sign-in");
  const sending = Promise.withResolvers<void>();
  await page.route("**/api/auth/sign-in", async (route) => {
    await sending.promise;
    await route.fulfill({ status: 503 });
  });
  await field(page, "Email").fill("alex@example.com");
  await field(page, "Password").fill(PASSWORD);
  await button(page, "Sign in").click();
  await field(page, "Email").fill("");
  sending.resolve();

  await page.getByRole("alert").getByText("Signing in is busy right now.").waitFor();
}, 30_000);

test("without a connection, both ways to sign in say so at once", async () => {
  const page = await open("/sign-in");
  await page.context().setOffline(true);
  await field(page, "Email").fill("alex@example.com");
  await field(page, "Password").fill(PASSWORD);
  await button(page, "Sign in").click();
  await page.getByRole("alert").getByText("There is no connection.").waitFor();

  await button(page, "Continue with Google").click();
  await page.getByRole("listitem").filter({ hasText: "There is no connection." }).waitFor();
}, 30_000);

test("a password manager can tell the fields apart", async () => {
  const readFields = async (path: string) =>
    (await open(path))
      .locator("form input")
      .evaluateAll((inputs) =>
        inputs.map((input) => [input.getAttribute("name"), input.getAttribute("autocomplete")]),
      );

  expect(await readFields("/sign-in")).toEqual([
    ["email", "username"],
    ["password", "current-password"],
  ]);
  expect(await readFields("/register")).toEqual([
    ["name", "name"],
    ["email", "email"],
    ["password", "new-password"],
    ["repeatedPassword", "new-password"],
  ]);
}, 30_000);

test("the message about Google leaves with the first try with a password", async () => {
  const page = await open("/sign-in?error=access_denied");
  await page.getByText("Sign-in was cancelled.").waitFor();
  await button(page, "Sign in").click();

  await page.getByText("Sign-in was cancelled.").waitFor({ state: "detached" });
}, 30_000);

test("the address with Google's code is not kept for the back button", async () => {
  const page = await open("/register");
  await page.goto("/sign-in?error=access_denied");
  await page.waitForFunction(() => location.search === "");
  await page.goBack();

  await button(page, "Create account").waitFor();
}, 30_000);

test("a wrong password is said, and what was typed stays", async () => {
  const page = await open("/sign-in");
  await field(page, "Email").fill("nobody@example.com");
  await field(page, "Password").fill(PASSWORD);
  await button(page, "Sign in").click();

  const problem = page.getByRole("alert");
  await problem.getByText("The email or the password is wrong.").waitFor();
  expect(await hasFocus(problem)).toBe(true);
  expect(await field(page, "Email").inputValue()).toBe("nobody@example.com");
  expect(await field(page, "Password").inputValue()).toBe(PASSWORD);
}, 30_000);

test("a request that Cloudflare stops shows that signing in is busy, and keeps the text", async () => {
  const page = await open("/sign-in");
  await answerWith(page, "sign-in", 503, "error code: 1102");
  await field(page, "Email").fill("alex@example.com");
  await field(page, "Password").fill(PASSWORD);
  await button(page, "Sign in").click();

  await page.getByText("Signing in is busy right now.").waitFor();
  expect(await field(page, "Password").inputValue()).toBe(PASSWORD);
}, 30_000);

test("registering says what is missing, too short or different", async () => {
  const page = await open("/register");
  await button(page, "Create account").click();
  expect(await page.getByText("This is needed.").count()).toBe(4);
  expect(await hasFocus(field(page, "Name"))).toBe(true);

  await fillRegister(page, "alex@example");
  await field(page, "Password").fill("short");
  await page.getByText("This is not valid.").waitFor();
  await page.getByText("Use at least 10 characters.").waitFor();

  await fillRegister(page, "alex@example.com");
  await field(page, "Repeat password").fill("another-password");
  await page.getByText("The two passwords are not the same.").waitFor();
}, 30_000);

test("a password can be shown and hidden", async () => {
  const page = await open("/sign-in");
  const password = field(page, "Password");
  await password.fill(PASSWORD);
  expect(await password.getAttribute("type")).toBe("password");
  await button(page, "Show Password").click();
  expect(await password.getAttribute("type")).toBe("text");
  await button(page, "Hide Password").click();
  expect(await password.getAttribute("type")).toBe("password");
}, 30_000);

test("Continue with Google leads to Google", async () => {
  const page = await open("/sign-in");
  await page.route("https://accounts.google.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Google</h1>" }),
  );
  await button(page, "Continue with Google").click();

  await page.getByRole("heading", { name: "Google" }).waitFor();
  const address = new URL(page.url());
  expect(address.searchParams.get("redirect_uri")).toBe(
    "http://localhost/api/auth/callback/google",
  );
}, 30_000);

test.each([
  { code: "account_not_linked", text: "This email already has a password. Sign in with it." },
  { code: "access_denied", text: "Sign-in was cancelled." },
  {
    code: "Call+this+number",
    text: "Signing in with Google did not work. Please try again.",
  },
])(
  "after Google, the code $code becomes our own text and leaves the address",
  async ({ code, text }) => {
    const page = await open(`/sign-in?error=${code}`);

    expect(await page.getByRole("alert").innerText()).toBe(text);
    await page.waitForFunction(() => location.search === "");
  },
  30_000,
);

test("an iPhone shows signing in without scrolling", async () => {
  await getPage().setViewportSize({ width: 390, height: 664 });
  const page = await open("/sign-in");
  await page.evaluate(() => document.fonts.ready.then(() => null));
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(664);
}, 30_000);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake on both pages in $colorScheme, $direction, and they fit",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    for (const path of PAGES) {
      const page = await open(path);
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, direction);
      // With the errors, because they have colors of their own.
      await button(page, path === "/sign-in" ? "Sign in" : "Create account").click();
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 740 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      }
    }
  },
  30_000,
);
