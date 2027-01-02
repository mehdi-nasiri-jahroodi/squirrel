import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { homePage } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import { button, field, fillRegister, hasFocus } from "./sign-in-page.ts";
import { homeId, signInAs } from "./signed-in-as.ts";

// Several homes: choosing one, creating another, and losing one.
const getPage = openApp();
const PHONE = { width: 360, height: 740 };
const OAK = { name: "Oak Street" };
const BEACH = { name: "Beach house", role: "editor" } as const;

const readPath = (page: Page) => page.evaluate(() => location.pathname);
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const list = (page: Page) => page.getByRole("dialog", { name: "Your homes" });
const row = (page: Page, name: string) => list(page).getByRole("button", { name });

async function openOakStreet(page = getPage()) {
  await signInAs(page, "Alex", [OAK, BEACH]);
  await page.goto("/");
  await homePage(page, OAK.name).waitFor();
  return page;
}

async function openList(page: Page, name: string) {
  await button(page, name).click();
  await list(page).waitFor();
}

// The expense in the list or the table was paid by this person, so it is the one of that home.
const waitForPayer = (page: Page, payer: string) =>
  page
    .getByRole("main")
    .locator("li, tr:has(th[scope=row])")
    .filter({ hasText: payer })
    .first()
    .waitFor();

test.each([
  { device: "the web", size: { width: 1280, height: 740 } },
  { device: "a phone", size: PHONE },
])(
  "on $device, the name of the home opens the list and leads to the other home",
  async ({ size }) => {
    await getPage().setViewportSize(size);
    const page = await openOakStreet();
    await openList(page, OAK.name);
    expect(await list(page).getByRole("listitem").allInnerTexts()).toEqual([
      "O\nOak Street\nOwner, 1 person",
      "B\nBeach house\nEditor, 1 person",
      "Create another home",
    ]);
    expect(await row(page, OAK.name).getAttribute("aria-current")).toBe("true");
    expect(await row(page, BEACH.name).getAttribute("aria-current")).toBe("false");

    await row(page, BEACH.name).click();
    await homePage(page, BEACH.name).waitFor();
    await waitForPayer(page, "Alex in Beach house");
    expect(await readPath(page)).toBe(`/homes/${homeId(BEACH.name)}/expenses`);
    expect(await list(page).count()).toBe(0);
    expect(await hasFocus(homePage(page, BEACH.name))).toBe(true);

    await page.goBack();
    await homePage(page, OAK.name).waitFor();
    expect(await readPath(page)).toBe(`/homes/${homeId(OAK.name)}/expenses`);
  },
  30_000,
);

test.each([
  { device: "the web", size: { width: 1280, height: 740 } },
  { device: "a phone", size: PHONE },
])(
  "on $device, choosing the open home only closes the list",
  async ({ size }) => {
    await getPage().setViewportSize(size);
    const page = await openOakStreet();
    await openList(page, OAK.name);
    await row(page, OAK.name).click();

    await list(page).waitFor({ state: "detached" });
    await homePage(page, OAK.name).waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === "Oak Street");
  },
  30_000,
);

test("the list works with only the keyboard", async () => {
  const page = await openOakStreet();
  await button(page, OAK.name).focus();
  await page.keyboard.press("Enter");
  await list(page).waitFor();
  await page.keyboard.press("Escape");
  await list(page).waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement?.textContent === "Oak Street");

  await page.keyboard.press("Enter");
  await list(page).waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent?.includes("Owner"));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await homePage(page, BEACH.name).waitFor();
}, 30_000);

test("the app starts with the home used last, and with the first one if that is gone", async () => {
  const page = await openOakStreet();
  await page.goto(`/homes/${homeId(BEACH.name)}`);
  await homePage(page, BEACH.name).waitFor();
  await page.goto("/");
  await homePage(page, BEACH.name).waitFor();

  await signInAs(page, "Alex", [OAK]);
  await page.goto("/");
  await homePage(page, OAK.name).waitFor();
}, 30_000);

test("two tabs show two homes, also after a reload", async () => {
  const first = await openOakStreet();
  const second = await first.context().newPage();
  await openOakStreet(second);
  await openList(second, OAK.name);
  await row(second, BEACH.name).click();
  await homePage(second, BEACH.name).waitFor();

  await first.reload();
  await homePage(first, OAK.name).waitFor();
  await waitForPayer(first, "Alex in Oak Street");
  await second.reload();
  await homePage(second, BEACH.name).waitFor();
  await waitForPayer(second, "Alex in Beach house");
}, 30_000);

test("leaving the form for another home leads back to the home it was opened from", async () => {
  const page = await openOakStreet();
  await openList(page, OAK.name);
  await row(page, "Create another home").click();
  await heading(page, "Create another home").waitFor();
  // Another tab used another home in the meantime.
  await page.evaluate((id) => localStorage.setItem("last-home", id), homeId(BEACH.name));
  await button(page, "Back").click();
  await homePage(page, OAK.name).waitFor();

  await page.goto("about:blank");
  const direct = await page.context().newPage();
  await signInAs(direct, "Alex", [OAK]);
  await direct.goto("/setup");
  await button(direct, "Back").click();
  await homePage(direct, OAK.name).waitFor();
}, 30_000);

test("a home that is saved after leaving the form does not open by itself", async () => {
  const page = await openOakStreet();
  const sending = Promise.withResolvers<void>();
  await page.route("**/api/households", async (route) => {
    await sending.promise;
    // Safe assertion: this is what the form sends.
    const home = route.request().postDataJSON() as { id: string; name: string };
    await route.fulfill({ status: 201, json: { ...home, members: [], categories: [] } });
  });
  await openList(page, OAK.name);
  await row(page, "Create another home").click();
  await field(page, "Name").fill("Late home");
  await page.getByLabel("Currency", { exact: true }).click();
  await page.getByRole("option", { name: "Euro, EUR" }).click();
  await button(page, "Create home").click();
  await button(page, "Back").click();
  await homePage(page, OAK.name).waitFor();
  sending.resolve();

  await openList(page, OAK.name);
  await row(page, "Late home").waitFor();
  expect(await readPath(page)).toBe(`/homes/${homeId(OAK.name)}/expenses`);
}, 30_000);

test("the address of a home that is not one's own leads to the own one", async () => {
  const page = await openOakStreet();
  await page.goto("/homes/unknown");
  await homePage(page, OAK.name).waitFor();
  expect(await readPath(page)).toBe(`/homes/${homeId(OAK.name)}/expenses`);
}, 30_000);

test("when the access to a home was removed, the app leads to another one", async () => {
  const page = await openOakStreet();
  // Removed after the app has loaded the list of homes.
  await page.route(`**/api/households/${homeId(BEACH.name)}`, async (route) => {
    await signInAs(page, "Alex", [OAK]);
    await route.fulfill({
      status: 404,
      json: { code: "household_not_found", requestId: "a1b2" },
    });
  });
  await openList(page, OAK.name);
  await row(page, BEACH.name).click();

  await waitForPayer(page, "Alex in Oak Street");
  expect(await readPath(page)).toBe(`/homes/${homeId(OAK.name)}/expenses`);
  expect(await button(page, OAK.name).getAttribute("aria-expanded")).toBe("false");
  await openList(page, OAK.name);
  // By its text, because everything behind an open sheet is hidden from screen readers.
  expect(await page.locator("header button").first().getAttribute("aria-expanded")).toBe("true");
  expect(await row(page, BEACH.name).count()).toBe(0);
}, 30_000);

test("a person with a home creates another one, with the real API", async () => {
  const page = getPage();
  await page.goto("/register");
  await fillRegister(page, "alex@example.com");
  await button(page, "Create account").click();
  const create = async () => {
    await page.getByLabel("Currency", { exact: true }).click();
    await page.getByRole("option", { name: "Euro, EUR" }).click();
    await button(page, "Create home").click();
  };
  await heading(page, "Set up your home").waitFor();
  expect(await button(page, "Back").count()).toBe(0);
  await create();
  await homePage(page, "Our home").waitFor();
  const firstAddress = await readPath(page);

  await openList(page, "Our home");
  await row(page, "Create another home").click();
  await heading(page, "Create another home").waitFor();
  expect(await field(page, "Name").inputValue()).toBe("");
  expect(await button(page, "Sign out").count()).toBe(0);
  await button(page, "Back").click();
  await homePage(page, "Our home").waitFor();

  await openList(page, "Our home");
  await row(page, "Create another home").click();
  await field(page, "Name").fill("Beach house");
  await create();
  await homePage(page, "Beach house").waitFor();
  expect(await readPath(page)).not.toBe(firstAddress);
  // The form is no longer in the history.
  await page.goBack();
  await homePage(page, "Our home").waitFor();
  expect(await readPath(page)).toBe(firstAddress);
}, 30_000);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake in the list in $colorScheme, $direction, and it fits",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openOakStreet();
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      await openList(page, OAK.name);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      await page.keyboard.press("Escape");
      await list(page).waitFor({ state: "detached" });
    }
  },
  30_000,
);
