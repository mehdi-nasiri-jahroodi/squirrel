import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import { chooseInProfile, homePage } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import {
  dialog,
  heading,
  HOME,
  INVITE,
  linkField,
  openPeople,
  PHONE,
  refuse,
  ROBIN,
  row,
  rows,
} from "./people-page.ts";
import { button, field, fillRegister, hasFocus } from "./sign-in-page.ts";
import { signInAs } from "./signed-in-as.ts";

// Who is in a home: the list, adding, and removing access.
const getPage = openApp();

test("the owner invites someone, creates a new link, cancels it, and adds a pet, with the real API", async () => {
  const page = getPage();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/register");
  await fillRegister(page, "alex@example.com");
  await button(page, "Create account").click();
  await page.getByLabel("Currency", { exact: true }).click();
  await page.getByRole("option", { name: "Euro, EUR" }).click();
  await button(page, "Create home").click();
  await homePage(page, "Our home").waitFor();
  await chooseInProfile(page, "People");
  await heading(page, "People").waitFor();
  expect(await rows(page).allInnerTexts()).toEqual(["A\nAlex\nYou, owner"]);

  await button(page, "Invite someone").click();
  await field(page, "Name").fill("Noor");
  await button(page, "Create link").click();
  await dialog(page, "Invite Noor").waitFor();
  const firstLink = await linkField(page).inputValue();
  expect(firstLink).toMatch(/^http:\/\/localhost\/invite#[\w-]{43}$/);
  await button(page, "Copy").click();
  await page.getByText("Copied").waitFor({ state: "attached" });
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(firstLink);
  await button(page, "Close").click();

  await row(page, "Noor").getByRole("button").click();
  await dialog(page, "Noor is invited").waitFor();
  await button(page, "Create a new link").click();
  await linkField(page).waitFor();
  expect(await linkField(page).inputValue()).not.toBe(firstLink);
  await button(page, "Cancel invite").click();
  await dialog(page, "Invite Noor").waitFor({ state: "detached" });
  await row(page, "Noor").getByText("Adult, no login").waitFor();

  await button(page, "Add without an invite").click();
  await field(page, "Name").fill("Momo");
  await page.getByRole("radio", { name: "Pet" }).click();
  await button(page, "Add").click();
  await row(page, "Momo").getByText("Pet, no login").waitFor();
  await page.getByRole("dialog").waitFor({ state: "detached" });
  expect(await rows(page).count()).toBe(3);

  await button(page, "Back").click();
  await homePage(page, "Our home").waitFor();
  await button(page, "Our home").click();
  await page.getByText("Owner, 3 people").waitFor();
}, 30_000);

test("each person shows what they are, and the owner what can be done", async () => {
  const page = await openPeople(getPage());

  expect(await rows(page).allInnerTexts()).toEqual([
    "A\nAlex in Oak Street\nYou, owner",
    "K\nKim\nEditor",
    "S\nSam\nInvited, until 23 January",
    "R\nRobin\nAdult, no login\nInvite",
    "M\nMia\nChild, no login",
  ]);
  expect(await row(page, "Alex").getByRole("button").count()).toBe(0);
  expect(await button(page, "More for Kim").count()).toBe(1);
  expect(await button(page, "Invite Robin").count()).toBe(1);
  expect(await row(page, "Mia").getByRole("button").count()).toBe(0);
});

test("an editor sees everyone, and can change nothing", async () => {
  const page = await openPeople(getPage(), "editor");

  expect(await row(page, "Alex").innerText()).toContain("You, editor");
  expect(await row(page, "Robin").innerText()).toBe("R\nRobin\nAdult, no login");
  expect(await page.getByRole("main").getByRole("button").count()).toBe(1);
  expect(await button(page, "Back").count()).toBe(1);
});

test("a slow save does not close what was opened since", async () => {
  const page = await openPeople(getPage());
  const sending = Promise.withResolvers<void>();
  await page.route("**/api/households/*/members", async (route) => {
    await sending.promise;
    await route.fulfill({ status: 201, json: { id: "momo" } });
  });
  await button(page, "Add without an invite").click();
  await field(page, "Name").fill("Momo");
  await button(page, "Add").click();
  await button(page, "Close").click();
  await button(page, "Invite someone").click();
  await field(page, "Name").fill("Noor");
  const reloaded = page.waitForResponse("**/api/me");
  sending.resolve();
  await reloaded;
  await page.waitForTimeout(200);

  expect(await field(page, "Name").inputValue()).toBe("Noor");
}, 30_000);

test.each([
  { device: "the web", size: { width: 1280, height: 740 } },
  { device: "a phone", size: PHONE },
])(
  "on $device, access is removed only after a question",
  async ({ size }) => {
    await getPage().setViewportSize(size);
    const page = await openPeople(getPage());
    const question = page.getByRole("alertdialog", { name: "Remove access for Kim?" });
    const ask = async () => {
      await button(page, "More for Kim").click();
      await page.getByRole("menuitem", { name: "Remove access" }).click();
      await question.waitFor();
    };
    await ask();
    await question.getByRole("button", { name: "Cancel" }).click();
    await question.waitFor({ state: "detached" });
    expect(await hasFocus(button(page, "More for Kim"))).toBe(true);

    await ask();
    await refuse(page, "members/kim/access", "internal_error", 500);
    await question.getByRole("button", { name: "Remove access" }).click();
    await page.getByText("Something went wrong. Please try again.").first().waitFor();
    expect(await question.count()).toBe(1);

    await page.route("**/api/households/*/members/kim/access", async (route) => {
      expect(route.request().method()).toBe("DELETE");
      await signInAs(page, "Alex", [
        { name: HOME, others: [{ ...ROBIN, id: "kim", displayName: "Kim" }] },
      ]);
      await route.fulfill({ status: 204 });
    });
    await question.getByRole("button", { name: "Remove access" }).click();
    await question.waitFor({ state: "detached" });
    expect(await row(page, "Kim").innerText()).toContain("Adult, no login");
    // Its button is gone, so the page has the focus.
    expect(await hasFocus(page.getByRole("main"))).toBe(true);
  },
  30_000,
);

test("the page can be opened directly, and leads back to its home", async () => {
  const page = await openPeople(getPage());
  await button(page, "Back").click();
  await homePage(page, HOME).waitFor();
});

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake on the page and in each step in $colorScheme, $direction, and it fits",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openPeople(getPage());
    await page.route("**/api/households/*/invites", (route) =>
      route.fulfill({ status: 201, json: INVITE }),
    );
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const check = async (width: number) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    };
    const close = async () => {
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached" });
    };
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      await check(width);
      await button(page, "Invite someone").click();
      await check(width);
      await close();
      await row(page, "Sam").getByRole("button").click();
      await check(width);
      await button(page, "Create a new link").click();
      await linkField(page).waitFor();
      await check(width);
      await close();
    }
  },
  60_000,
);
