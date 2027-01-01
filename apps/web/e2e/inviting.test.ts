import { expect, test } from "bun:test";
import { openApp } from "./open-app.ts";
import { dialog, HOME, INVITE, linkField, openPeople, refuse, ROBIN, row } from "./people-page.ts";
import { button, field, hasFocus } from "./sign-in-page.ts";
import { signInAs } from "./signed-in-as.ts";

// The sheet of an invite on the People page: creating, sharing, copying and cancelling.
const getPage = openApp();

test("the link of someone in the list is shared with the share window of the device", async () => {
  const page = getPage();
  await page.addInitScript(() => {
    const shared: unknown[] = [];
    Object.assign(window, { shared });
    navigator.share = async (content) => {
      shared.push(content);
      if (shared.length === 1) throw new DOMException("closed", "AbortError");
      if (shared.length === 2) throw new DOMException("refused", "NotAllowedError");
    };
  });
  await openPeople(page);
  await page.route("**/api/households/*/invites", (route) =>
    route.fulfill({ status: 201, json: INVITE }),
  );
  await button(page, "Invite Robin").click();
  await button(page, "Create link").click();
  await linkField(page).waitFor();
  expect(await page.getByText("Works once, until 23 January").count()).toBe(1);

  await button(page, "Share link").click();
  await page.waitForFunction(() => Reflect.get(window, "shared").length === 1);
  expect(await page.getByText("could not be shared").count()).toBe(0);
  await button(page, "Share link").click();
  await page.getByText("The link could not be shared. Copy it instead.").first().waitFor();
  expect(await page.evaluate(() => Reflect.get(window, "shared"))).toEqual(
    Array(2).fill({ url: "http://localhost/invite#invented" }),
  );
}, 30_000);

test("without a share window, and when copying is not allowed, the link is selected", async () => {
  const page = getPage();
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, "share");
    navigator.clipboard.writeText = async () => {
      throw new DOMException("refused", "NotAllowedError");
    };
  });
  await openPeople(page);
  await page.route("**/api/households/*/invites", (route) =>
    route.fulfill({ status: 201, json: INVITE }),
  );
  await button(page, "Invite Robin").click();
  await button(page, "Create link").click();
  await button(page, "Copy").click();

  await page.getByText("This could not be copied.").waitFor();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(
    "http://localhost/invite#invented",
  );
  expect(await button(page, "Share link").count()).toBe(0);
}, 30_000);

test("when the link cannot be created, the form says why and keeps the name", async () => {
  const page = await openPeople(getPage());
  await refuse(page, "invites", "too_many_members", 409);
  await button(page, "Invite someone").click();
  await button(page, "Create link").click();
  await page.getByText("This is needed.").waitFor();
  await field(page, "Name").fill("Noor");
  await button(page, "Create link").click();

  await page.getByText("This home is full. Nobody else can be added.").waitFor();
  expect(await field(page, "Name").inputValue()).toBe("Noor");

  // Another opening starts empty.
  await page.keyboard.press("Escape");
  await button(page, "Invite someone").click();
  expect(await field(page, "Name").inputValue()).toBe("");
}, 30_000);

test("a failed cancel is said also after the sheet was closed", async () => {
  const page = await openPeople(getPage());
  const sending = Promise.withResolvers<void>();
  await page.route("**/api/households/*/invites/sam", async (route) => {
    await sending.promise;
    await route.fulfill({ status: 409, json: { code: "member_has_login", requestId: "a1b2" } });
  });
  await row(page, "Sam").getByRole("button").click();
  await button(page, "Cancel invite").click();
  await button(page, "Close").click();
  sending.resolve();

  await page.getByText("This person has joined already.").first().waitFor();
}, 30_000);

test("someone who has joined in the meantime is shown after a refused invite", async () => {
  const page = await openPeople(getPage());
  await button(page, "Invite Robin").click();
  await signInAs(page, "Alex", [{ name: HOME, others: [{ ...ROBIN, role: "editor" }] }]);
  await refuse(page, "invites", "member_has_login", 409);
  await button(page, "Create link").click();

  await page.getByText("This person has joined already.").first().waitFor();
  await button(page, "Close").click();
  await row(page, "Robin").getByText("Editor").waitFor();
}, 30_000);

test("an invite is created with only the keyboard", async () => {
  const page = await openPeople(getPage());
  await page.route("**/api/households/*/invites", (route) =>
    route.fulfill({ status: 201, json: INVITE }),
  );
  await button(page, "Invite someone").focus();
  await page.keyboard.press("Enter");
  await dialog(page, "Invite someone").waitFor();
  await page.keyboard.type("Noor");
  await page.keyboard.press("Enter");
  await dialog(page, "Invite Noor").waitFor();
  await page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
  await page.keyboard.press("Escape");
  await dialog(page, "Invite Noor").waitFor({ state: "detached" });
  expect(await hasFocus(button(page, "Invite someone"))).toBe(true);
}, 30_000);
