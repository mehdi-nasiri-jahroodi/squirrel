import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { openApp } from "./open-app.ts";
import { button, field, fillRegister, hasFocus } from "./sign-in-page.ts";
import { signInAs } from "./signed-in-as.ts";

// Setting up a home, and the home page after it. Only some tests use the real API, because all of
// them together may send 10 requests a minute to /api/auth and 30 others without a sign-in.
const getPage = openApp();
const PHONE = { width: 360, height: 740 };

const readPath = (page: Page) => page.evaluate(() => location.pathname);
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const memberRows = (page: Page) => page.getByRole("group", { name: "Who is in it?" });
const currency = (page: Page) => page.getByLabel("Currency", { exact: true });

async function register(email: string) {
  const page = getPage();
  await page.goto("/register");
  await fillRegister(page, email);
  await button(page, "Create account").click();
  await heading(page, "Set up your home").waitFor();
  return page;
}

async function openWithoutApi() {
  const page = getPage();
  await signInAs(page, "Alex", []);
  await page.goto("/setup");
  await heading(page, "Set up your home").waitFor();
  return page;
}

async function chooseEuro(page: Page) {
  await currency(page).click();
  await page.getByRole("option", { name: "Euro, EUR" }).click();
}

async function addMember(page: Page, name: string, type = "Adult") {
  await button(page, "Add a person or pet").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Name" }).fill(name);
  await dialog.getByRole("radio", { name: type }).click();
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await dialog.waitFor({ state: "detached" });
}

test("a new person sets up a home, sees it, and finds it again", async () => {
  const page = await register("alex@example.com");
  expect(await readPath(page)).toBe("/setup");
  await page.goto("/");
  await heading(page, "Set up your home").waitFor();

  await field(page, "Name").fill("  Oak Street  ");
  await chooseEuro(page);
  await addMember(page, "Sam");
  await addMember(page, "Wrong");
  await addMember(page, "Momo", "Pet");
  await button(page, "Remove Wrong").click();
  expect(await hasFocus(memberRows(page))).toBe(true);
  await memberRows(page).getByRole("button", { name: "Alex" }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("Lex");
  await button(page, "Done").click();
  await button(page, "Create home").click();

  await heading(page, "Oak Street").waitFor();
  const address = await readPath(page);
  expect(address).toStartWith("/homes/");
  const rows = page.getByRole("list").first().getByRole("listitem");
  expect(await rows.allInnerTexts()).toEqual(
    ["L\nLex\nOwner", "S\nSam\nAdult", "M\nMomo\nPet"].map((text) => expect.stringContaining(text)),
  );
  const categories = page.getByRole("list").nth(1).getByRole("listitem");
  expect(await categories.count()).toBe(14);
  expect(await categories.last().innerText()).toBe("Other");

  await page.goto("/");
  await heading(page, "Oak Street").waitFor();
  expect(await readPath(page)).toBe(address);
}, 30_000);

test("setting up a home works with only the keyboard", async () => {
  const page = await register("kim@example.com");
  await field(page, "Name").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.getByRole("option").first().waitFor();
  await page.keyboard.type("Euro");
  await page.keyboard.press("Enter");
  await page.getByRole("listbox").waitFor({ state: "detached" });
  // The list gives the focus back a moment after it is gone.
  await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "combobox");

  // Over the time zone and the own name.
  for (let count = 0; count < 3; count += 1) await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.type("Mia");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await page.locator("[role=radio][aria-checked=true]", { hasText: "Child" }).waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement?.textContent === "Add a person or pet");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");

  await heading(page, "Our home").waitFor();
  await page.getByText("Mia").waitFor();
  await page.getByText("Child", { exact: true }).waitFor();
}, 30_000);

test("when the answer is lost, the home opens and no error is shown", async () => {
  const page = await register("lost@example.com");
  let sent = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/households")) sent += 1;
  });
  // The API saves the home, but the first answer does not arrive.
  await page.evaluate(() => {
    const realFetch = window.fetch;
    const loseAnswer = async (...request: Parameters<typeof fetch>) => {
      await realFetch(...request);
      window.fetch = realFetch;
      throw new TypeError("Failed to fetch");
    };
    window.fetch = Object.assign(loseAnswer, { preconnect: realFetch.preconnect });
  });
  await chooseEuro(page);
  // Screen readers also say an error that is there for only a moment.
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector("form [role=alert]")) document.body.dataset.errorShown = "";
    }).observe(document.body, { childList: true, subtree: true });
  });
  await button(page, "Create home").click();

  await heading(page, "Our home").waitFor();
  expect(sent).toBe(2);
  expect(await page.locator("[data-error-shown]").count()).toBe(0);
  await page.reload();
  await heading(page, "Our home").waitFor();
  // One member and the categories. A message would come a moment later, as one more entry.
  await page.getByText("Groceries").waitFor();
  await page.waitForTimeout(300);
  expect(await page.getByRole("listitem").count()).toBe(15);
}, 30_000);

test("a home that cannot be loaded says so and can try again", async () => {
  const page = getPage();
  await signInAs(page, "Alex");
  await page.route("**/api/households/home-of-alex", (route) =>
    route.fulfill({ status: 429, json: { code: "too_many_requests", requestId: "a1b2" } }),
  );
  await page.goto("/");
  await page.getByText("Your home could not be loaded.").waitFor();

  await page.unroute("**/api/households/home-of-alex");
  await signInAs(page, "Alex");
  await button(page, "Try again").click();
  await page.getByText("Rent", { exact: true }).waitFor();
}, 30_000);

test("without a connection, the form says so and keeps everything", async () => {
  const page = await openWithoutApi();
  await chooseEuro(page);
  await addMember(page, "Sam");
  await page.unroute("**/api/me");
  await page.route("**/api/**", (route) => route.abort());
  await button(page, "Create home").click();

  await page.getByRole("alert").waitFor();
  expect(await currency(page).innerText()).toBe("Euro, EUR");
  await memberRows(page).getByText("Sam").waitFor();
}, 30_000);

test("the form starts with what it can know, and asks for the currency", async () => {
  const page = await openWithoutApi();
  expect(await field(page, "Name").inputValue()).toBe("Our home");
  expect(await page.getByLabel("Time zone").innerText()).toStartWith("Tehran,");
  await memberRows(page).getByText("Alex", { exact: true }).waitFor();

  await button(page, "Create home").click();
  await page.getByText("This is needed.").waitFor();
  expect(await hasFocus(currency(page))).toBe(true);
}, 30_000);

test("the currency of the device's place is suggested, and another can be chosen", async () => {
  const page = getPage();
  // Before the app reads it, because the time zone of a page cannot be changed later.
  await page.addInitScript(() => {
    const original = Intl.DateTimeFormat.prototype.resolvedOptions;
    Intl.DateTimeFormat.prototype.resolvedOptions = function () {
      return { ...original.call(this), timeZone: "Europe/London" };
    };
  });
  await openWithoutApi();
  expect(await currency(page).innerText()).toBe("British Pound, GBP");

  await chooseEuro(page);
  expect(await currency(page).innerText()).toBe("Euro, EUR");
}, 30_000);

test("a member needs a name, and each new one starts empty", async () => {
  const page = await openWithoutApi();
  await addMember(page, "Momo", "Pet");
  await button(page, "Add a person or pet").click();
  const dialog = page.getByRole("dialog");
  expect(await dialog.getByRole("textbox").inputValue()).toBe("");
  expect(await dialog.getByRole("radio", { name: "Adult" }).isChecked()).toBe(true);

  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await dialog.getByText("This is needed.").waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  expect(await memberRows(page).getByRole("listitem").count()).toBe(3);
}, 30_000);

test("when another tab signed in someone else, nothing that was typed stays", async () => {
  const page = await openWithoutApi();
  await field(page, "Name").fill("Home of Alex");
  await addMember(page, "Sam");

  await signInAs(page, "Robin", []);
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true })),
  );

  await memberRows(page).getByText("Robin", { exact: true }).waitFor();
  expect(await field(page, "Name").inputValue()).toBe("Our home");
  expect(await memberRows(page).getByText("Sam").count()).toBe(0);
}, 30_000);

test("the back button closes only the dialog", async () => {
  const page = await openWithoutApi();
  await field(page, "Name").fill("Oak Street");
  await button(page, "Add a person or pet").click();
  await page.getByRole("dialog").waitFor();
  // The dialog gets its entry in the history a moment later.
  await page.waitForFunction(() => window.history.state?.overlayDepth === 1);
  await page.goBack();

  await page.getByRole("dialog").waitFor({ state: "detached" });
  expect(await readPath(page)).toBe("/setup");
  expect(await field(page, "Name").inputValue()).toBe("Oak Street");
}, 30_000);

test("with 20 members, nobody can be added until one is removed", async () => {
  const page = await openWithoutApi();
  for (let count = 2; count <= 20; count += 1) await addMember(page, `Member ${count}`);
  expect(await button(page, "Add a person or pet").count()).toBe(0);

  await button(page, "Remove Member 20").click();
  await button(page, "Add a person or pet").waitFor();
}, 30_000);

test("on a phone, the time zones open at the chosen one", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  await openWithoutApi();
  await page.getByLabel("Time zone").click();
  const chosen = page.getByRole("dialog").locator("[aria-pressed=true]");
  await chosen.waitFor();

  const box = await chosen.boundingBox();
  expect(box?.y).toBeGreaterThan(0);
  expect(box?.y).toBeLessThan(PHONE.height);
}, 30_000);

test("someone with the wrong account can sign out", async () => {
  const page = await register("robin@example.com");
  await button(page, "Sign out").click();
  await button(page, "Sign in").waitFor();
}, 30_000);

async function expectNoMistakes(page: Page) {
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  }
}

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake on setup and home in $colorScheme, $direction, and they fit",
  async ({ colorScheme, direction }) => {
    const turn = () =>
      getPage().evaluate((dir) => {
        document.documentElement.dir = dir;
      }, direction);
    await getPage().emulateMedia({ colorScheme });
    const page = await openWithoutApi();
    await turn();
    await addMember(page, "A name of thirty characters ok");
    await button(page, "Create home").click();
    await page.getByText("This is needed.").waitFor();
    await expectNoMistakes(page);

    await button(page, "Add a person or pet").click();
    await page.getByRole("dialog").waitFor();
    await expectNoMistakes(page);

    await page.unroute("**/api/me");
    await signInAs(page, "Alex");
    await page.goto("/");
    await heading(page, "Home of Alex").waitFor();
    await turn();
    await expectNoMistakes(page);
  },
  30_000,
);
