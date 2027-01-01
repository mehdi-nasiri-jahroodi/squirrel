import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { chooseInProfile, homePage } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import { button, hasFocus } from "./sign-in-page.ts";
import { buildExpense, homeId, signInAs } from "./signed-in-as.ts";

// Every way through the app, from the bar of a phone and the one of a wide window.
const getPage = openApp();
const PHONE = { width: 360, height: 740 };
const OAK = "Oak Street";
const BEACH = "Beach house";
const EXPENSES_PATH = `/homes/${homeId(OAK)}/expenses`;
const PEOPLE_PATH = `/homes/${homeId(OAK)}/people`;

const readAddress = (page: Page) => page.evaluate(() => location.pathname + location.search);
const more = (page: Page) => page.getByRole("dialog", { name: "More" });
const inMore = (page: Page, name: string) => more(page).getByRole("button", { name });
const people = (page: Page) => page.getByRole("main", { name: "People" });

async function openOak(page: Page, otherHomes: string[] = [], path = "/") {
  await signInAs(
    page,
    "Alex",
    [OAK, ...otherHomes].map((name) => ({ name })),
  );
  await page.goto(path);
  await page.getByRole("main").waitFor();
  return page;
}

async function openMore(page: Page) {
  await button(page, "More").click();
  await more(page).waitFor();
}

async function openOnPhone(otherHomes?: string[], path?: string) {
  await getPage().setViewportSize(PHONE);
  return openOak(getPage(), otherHomes, path);
}

test("on the web, People and signing out are in the menu under the profile", async () => {
  const page = await openOak(getPage());
  const name = page.getByText(OAK, { exact: true });
  expect(await name.evaluate((text) => text.scrollWidth <= text.clientWidth)).toBe(true);
  await chooseInProfile(page, "People");
  await people(page).waitFor();
  expect(await hasFocus(people(page))).toBe(true);
  expect(await page.locator("[aria-current=page]:visible").count()).toBe(0);

  await page.getByRole("link", { name: "Expenses" }).click();
  await homePage(page, OAK).waitFor();
  expect(await page.locator("[aria-current=page]:visible").innerText()).toBe("Expenses");

  await page.route("**/api/auth/sign-out", (route) => route.fulfill({ json: { success: true } }));
  await page.route("**/api/me", (route) =>
    route.fulfill({ status: 401, json: { code: "not_signed_in", requestId: "a1b2" } }),
  );
  await chooseInProfile(page, "Sign out");
  await button(page, "Sign in").waitFor();
}, 30_000);

test("on a phone with one home, More has People, another home and signing out", async () => {
  const page = await openOnPhone();
  expect(await button(page, OAK).count()).toBe(0);
  await openMore(page);
  expect(await more(page).getByRole("listitem").allInnerTexts()).toEqual([
    "People\n1",
    "Create another home",
    "Sign out",
  ]);

  await inMore(page, "Create another home").click();
  await page.getByRole("heading", { name: "Create another home" }).waitFor();
  expect(await more(page).count()).toBe(0);
  await button(page, "Back").click();
  await homePage(page, OAK).waitFor();

  await page.route("**/api/auth/sign-out", (route) => route.fulfill({ status: 500 }));
  await openMore(page);
  await inMore(page, "Sign out").click();
  await page.getByText("Something went wrong.").first().waitFor();
  await page.route("**/api/auth/sign-out", (route) => route.fulfill({ json: { success: true } }));
  await page.route("**/api/me", (route) =>
    route.fulfill({ status: 401, json: { code: "not_signed_in", requestId: "a1b2" } }),
  );
  await inMore(page, "Sign out").click();
  await button(page, "Sign in").waitFor();
}, 30_000);

test("on a phone with two homes, the name above the title leads to the list of homes", async () => {
  const page = await openOnPhone([BEACH]);
  await openMore(page);
  expect(await inMore(page, "Create another home").count()).toBe(0);
  await page.keyboard.press("Escape");
  await more(page).waitFor({ state: "detached" });

  await button(page, OAK).click();
  const homes = page.getByRole("dialog", { name: "Your homes" });
  await homes.getByRole("button", { name: "Create another home" }).waitFor();
  await homes.getByRole("button", { name: BEACH }).click();
  await homePage(page, BEACH).waitFor();
  expect(await button(page, BEACH).count()).toBe(1);
}, 30_000);

test("People opens from More, and back leads to the same month with More closed", async () => {
  const page = await openOnPhone([], `${EXPENSES_PATH}?month=2026-11`);
  await openMore(page);
  // The sheet gets its entry in the history a moment later.
  await page.waitForFunction(() => window.history.state?.overlayDepth === 1);
  await inMore(page, "People").click();
  await people(page).waitFor();
  expect(await readAddress(page)).toBe(PEOPLE_PATH);
  expect(await more(page).count()).toBe(0);
  await page.waitForFunction(() => document.activeElement?.tagName === "MAIN");
  expect(await button(page, "More").getAttribute("aria-current")).toBe("page");

  await page.goBack();
  await homePage(page, OAK).waitFor();
  expect(await readAddress(page)).toBe(`${EXPENSES_PATH}?month=2026-11`);
  expect(await more(page).count()).toBe(0);
  await page.waitForFunction(() => !window.history.state?.overlayDepth);
}, 30_000);

test("on People, choosing People in More only closes it", async () => {
  const page = await openOnPhone([], PEOPLE_PATH);
  await openMore(page);
  await inMore(page, "People").click();
  await more(page).waitFor({ state: "detached" });
  await people(page).waitFor();
  expect(await hasFocus(button(page, "More"))).toBe(true);
}, 30_000);

test("More keeps the place in a long list, another page starts at its top, and back returns", async () => {
  await getPage().setViewportSize(PHONE);
  const page = getPage();
  const others = Array.from({ length: 15 }, (_, index) => ({
    id: `member-${index}`,
    displayName: `Member ${index}`,
    type: "adult" as const,
  }));
  const expenses = Array.from({ length: 30 }, () => buildExpense(OAK));
  await signInAs(page, "Alex", [{ name: OAK, others, expenses }]);
  await page.goto(EXPENSES_PATH);
  await page.getByRole("main").getByRole("listitem").first().waitFor();
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForFunction(() => window.scrollY === 900);

  await openMore(page);
  await page.keyboard.press("Escape");
  await more(page).waitFor({ state: "detached" });
  expect(await hasFocus(button(page, "More"))).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(900);

  await openMore(page);
  await inMore(page, "People").click();
  await page.getByText("Member 14").waitFor();
  await page.waitForFunction(() => window.scrollY === 0);

  await page.goBack();
  await homePage(page, OAK).waitFor();
  await page.waitForFunction(() => window.scrollY === 900);
}, 30_000);

test("an old bookmark of a home leads to its expenses, and back leaves it", async () => {
  const page = getPage();
  await openOak(page, [], "/nowhere");
  await page.goto(`/homes/${homeId(OAK)}`);
  await homePage(page, OAK).waitFor();
  expect(await readAddress(page)).toBe(EXPENSES_PATH);
  await page.goBack();
  await page.getByRole("heading", { name: "Page not found" }).waitFor();
}, 30_000);

test("a slow sign-out is shown in More and on the profile button", async () => {
  const page = await openOnPhone();
  let sending = Promise.withResolvers<void>();
  await page.route("**/api/auth/sign-out", async (route) => {
    await sending.promise;
    await route.fulfill({ status: 500 });
  });
  await openMore(page);
  await inMore(page, "Sign out").click();
  await more(page).locator("button[aria-busy=true]", { hasText: "Sign out" }).waitFor();
  sending.resolve();
  await page.getByText("Something went wrong.").first().waitFor();
  expect(await page.locator("[aria-busy=true]").count()).toBe(0);
  // Not Escape, which closes the message first.
  await inMore(page, "Close").click();
  await more(page).waitFor({ state: "detached" });

  sending = Promise.withResolvers();
  await page.setViewportSize({ width: 1280, height: 740 });
  await chooseInProfile(page, "Sign out");
  await page.locator("button[aria-busy=true][aria-label=Profile]").waitFor();
  sending.resolve();
  await page.locator("[aria-busy=true]").waitFor({ state: "detached" });
}, 30_000);

test("the bar of a phone works with only the keyboard", async () => {
  const page = await openOnPhone();
  await page.getByRole("link", { name: "Expenses" }).focus();
  await page.keyboard.press("Tab");
  expect(await hasFocus(button(page, "More"))).toBe(true);
  await page.keyboard.press("Enter");
  await more(page).waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await people(page).waitFor();
}, 30_000);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake in More and the profile menu in $colorScheme, $direction, and they fit",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openOak(getPage());
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      if (width < 768) await openMore(page);
      else await button(page, "Profile").click();
      await page.locator("[role=dialog], [role=menu]").waitFor();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      // Only the menu or sheet itself: behind an open menu, everything is hidden from axe too.
      const opened = new AxeBuilder({ page }).include("[role=dialog], [role=menu]");
      const { violations } = await opened.analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      await page.keyboard.press("Escape");
      await page.locator("[role=dialog], [role=menu]").waitFor({ state: "detached" });
    }
  },
  30_000,
);
