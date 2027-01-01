import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { homePage } from "./home-page.ts";
import { openApp } from "./open-app.ts";
import { button } from "./sign-in-page.ts";
import { homeId, signInAs } from "./signed-in-as.ts";

// What a link can lead to, with invented answers. The whole way is in joining.test.ts.
const getPage = openApp();
const OAK = "Oak Street";
const LINK = "/invite#invented-secret";
const OPEN = {
  status: "open",
  householdName: OAK,
  memberName: "Sam",
  inviterName: "Alex",
  expiresAt: "2027-01-23T12:00:00.000Z",
};
const ALREADY_IN = {
  status: "already_in_household",
  householdId: homeId(OAK),
  householdName: OAK,
  memberName: "Sam",
};
const JOINED = { status: "joined", householdId: homeId(OAK) };
const INVITED = `Alex invited you to ${OAK}`;

const readAddress = (page: Page) => page.evaluate(() => location.pathname + location.hash);
const readWaiting = (page: Page) => page.evaluate(() => sessionStorage.getItem("waiting-invite"));
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });

const answerOpen = (page: Page, json: object) =>
  page.route("**/api/invites/open", (route) => route.fulfill({ json }));
const refuse = (page: Page, action: string, code: string, status: number) =>
  page.route(`**/api/invites/${action}`, (route) =>
    route.fulfill({ status, json: { code, requestId: "a1b2" } }),
  );
const signOut = (page: Page) =>
  page.route("**/api/me", (route) =>
    route.fulfill({ status: 401, json: { code: "not_signed_in", requestId: "a1b2" } }),
  );

test("the secret is sent in the body, and never in an address", async () => {
  const page = getPage();
  const addresses: string[] = [];
  page.on("request", (request) => addresses.push(request.url()));
  await signOut(page);
  await answerOpen(page, OPEN);
  const request = page.waitForRequest("**/api/invites/open");
  await page.goto(LINK);
  await heading(page, INVITED).waitFor();

  expect((await request).postDataJSON()).toEqual({ secret: "invented-secret" });
  // The browser names the part after "#" to the test, but does not send it.
  const sent = addresses.map((address) => address.split("#")[0]);
  expect(sent.join()).not.toContain("invented-secret");
  expect(await readAddress(page)).toBe(LINK);
  await page.getByText("This link works once and ends on 23 January.").waitFor();
});

test("the invite waits while someone signs in with Google", async () => {
  const page = getPage();
  await signOut(page);
  await answerOpen(page, OPEN);
  await page.route("**/api/auth/google", (route) =>
    route.fulfill({ json: { url: "https://accounts.google.com/invented" } }),
  );
  // Google leads back to the start of the app, as our API tells it.
  await page.route("https://accounts.google.com/**", async (route) => {
    await signInAs(page, "Sam", []);
    await route.fulfill({
      contentType: "text/html",
      body: "<script>location.href = 'http://localhost/'</script>",
    });
  });
  await page.goto(LINK);
  await button(page, "Continue with Google").click();

  await button(page, `Join ${OAK}`).waitFor();
  expect(await readAddress(page)).toBe(LINK);
  // No home yet, so there is none to keep.
  expect(await page.getByText("You keep").count()).toBe(0);
}, 30_000);

test("leaving for another page does not open the invite again", async () => {
  const page = getPage();
  const sent: unknown[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/invites/open")) sent.push(request.postDataJSON());
  });
  await signOut(page);
  await answerOpen(page, OPEN);
  await page.goto(LINK);
  await button(page, "Create an account with email").click();
  await heading(page, "Create account").waitFor();
  await page.goBack();
  await page.getByRole("link", { name: "Sign in" }).click();
  await button(page, "Sign in").waitFor();

  expect(sent).toEqual([{ secret: "invented-secret" }]);
  expect(await readWaiting(page)).toBe("invented-secret");
});

test("'Not now' leads to the own home, and the invite no longer waits", async () => {
  const page = getPage();
  await signInAs(page, "Sam");
  await answerOpen(page, OPEN);
  await page.goto(LINK);
  await heading(page, INVITED).waitFor();
  await page.goto("/");
  await heading(page, INVITED).waitFor();

  await button(page, "Not now").click();
  await homePage(page, "Home of Sam").waitFor();
  await page.goto("/");
  await homePage(page, "Home of Sam").waitFor();
}, 30_000);

test("someone who is in the home already is told for whom the link is", async () => {
  const page = getPage();
  await signInAs(page, "Alex", [{ name: OAK }]);
  await answerOpen(page, ALREADY_IN);
  await page.goto(LINK);
  await heading(page, `You are already in ${OAK}`).waitFor();
  await page.getByText("This link is for Sam.").waitFor();
  expect(await readWaiting(page)).toBeNull();

  await button(page, `Open ${OAK}`).click();
  await homePage(page, OAK).waitFor();
});

test("the used link of someone who joined leads to the home, and is not in the history", async () => {
  const page = getPage();
  await signInAs(page, "Sam", [{ name: OAK, role: "editor" }]);
  await answerOpen(page, JOINED);
  await page.goto("/nowhere");
  await page.goto(LINK);
  await homePage(page, OAK).waitFor();
  await page.goBack();
  await heading(page, "Page not found").waitFor();
});

test.each([
  { who: "signed out", name: undefined, action: "Go to sign in", next: "Sign in" },
  { who: "signed in", name: "Sam", action: "Go to the start", next: "Home of Sam" },
])(
  "an ended link names nobody and leads on when $who",
  async ({ name, action, next }) => {
    const page = getPage();
    if (name) await signInAs(page, name);
    else await signOut(page);
    await refuse(page, "open", "invite_ended", 410);
    await page.goto(LINK);
    await heading(page, "This invite has ended").waitFor();
    expect(await page.getByText("If you have joined already, sign in.").count()).toBe(name ? 0 : 1);
    expect(await readWaiting(page)).toBeNull();

    await button(page, action).click();
    await button(page, next).waitFor();
  },
  30_000,
);

test("an invite that ends before joining shows the same page", async () => {
  const page = getPage();
  await signInAs(page, "Sam");
  await answerOpen(page, OPEN);
  await page.goto(LINK);
  await button(page, `Join ${OAK}`).waitFor();
  await refuse(page, "open", "invite_ended", 410);
  await refuse(page, "accept", "invite_ended", 410);
  await button(page, `Join ${OAK}`).click();

  await heading(page, "This invite has ended").waitFor();
  expect(await readWaiting(page)).toBeNull();
});

test("when joining fails, it is said, and can be tried again", async () => {
  const page = getPage();
  await signInAs(page, "Sam", []);
  await answerOpen(page, OPEN);
  await page.goto(LINK);
  await refuse(page, "accept", "internal_error", 500);
  await button(page, `Join ${OAK}`).click();
  await page.getByText("Something went wrong. Please try again.").first().waitFor();

  await page.route("**/api/invites/accept", async (route) => {
    await signInAs(page, "Sam", [{ name: OAK, role: "editor" }]);
    await route.fulfill({ json: { householdId: homeId(OAK) } });
  });
  await button(page, `Join ${OAK}`).click();
  await homePage(page, OAK).waitFor();
}, 30_000);

test("after joining, a failed list of homes can be loaded again, and no other home is offered", async () => {
  const page = getPage();
  await page.clock.install();
  await signInAs(page, "Sam", []);
  await answerOpen(page, OPEN);
  await page.goto(LINK);
  await button(page, `Join ${OAK}`).waitFor();
  await page.route("**/api/me", (route) => route.abort());
  await page.route("**/api/invites/accept", (route) =>
    route.fulfill({ json: { householdId: homeId(OAK) } }),
  );
  await button(page, `Join ${OAK}`).click();
  const again = button(page, "Try again");
  for (let count = 0; count < 20 && !(await again.isVisible()); count += 1) {
    await page.clock.runFor(2000);
  }
  await again.waitFor();

  await signInAs(page, "Sam", [{ name: OAK, role: "editor" }]);
  await again.click();
  await homePage(page, OAK).waitFor();
}, 30_000);

test("too many tries are said, with a way to try again", async () => {
  const page = getPage();
  await signOut(page);
  await refuse(page, "open", "too_many_requests", 429);
  await page.goto(LINK);
  await page.getByText("Too many tries. Wait a minute and try again.").waitFor();

  await answerOpen(page, OPEN);
  await button(page, "Try again").click();
  await heading(page, INVITED).waitFor();
});

test("another link in the same tab shows the other invite", async () => {
  const page = getPage();
  await signOut(page);
  await answerOpen(page, OPEN);
  await page.goto(LINK);
  await heading(page, INVITED).waitFor();
  await answerOpen(page, { ...OPEN, householdName: "Beach house" });
  await page.goto("/invite#another-secret");

  await heading(page, "Alex invited you to Beach house").waitFor();
  expect(await readWaiting(page)).toBe("another-secret");
});

test("the invite can be accepted with only the keyboard", async () => {
  const page = getPage();
  await signInAs(page, "Sam", [{ name: OAK, role: "editor" }]);
  await answerOpen(page, OPEN);
  await page.route("**/api/invites/accept", (route) =>
    route.fulfill({ json: { householdId: homeId(OAK) } }),
  );
  await page.goto(LINK);
  await button(page, `Join ${OAK}`).waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");

  await homePage(page, OAK).waitFor();
});

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake for any link in $colorScheme, $direction, and it fits",
  async ({ colorScheme, direction }) => {
    const page = getPage();
    await page.emulateMedia({ colorScheme });
    const check = async () => {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, direction);
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 740 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      }
    };
    const show = async (title: string) => {
      await page.goto("about:blank");
      await page.goto(LINK);
      await heading(page, title).waitFor();
      await check();
    };
    await answerOpen(page, OPEN);
    await signOut(page);
    await show(INVITED);
    await signInAs(page, "Sam");
    await show(INVITED);
    await answerOpen(page, ALREADY_IN);
    await show(`You are already in ${OAK}`);
    await refuse(page, "open", "invite_ended", 410);
    await show("This invite has ended");
  },
  60_000,
);
