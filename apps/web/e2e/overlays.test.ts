import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();
const PHONE = { width: 360, height: 740 };

const OVERLAYS = [
  { opener: "Dialog", role: "dialog", name: "Invite Sam" },
  { opener: "Sheet", role: "dialog", name: "Choose a category" },
  { opener: "Tall sheet", role: "dialog", name: "Choose a time zone" },
  { opener: "Full screen", role: "dialog", name: "Budgets" },
  { opener: "Open the form", role: "dialog", name: "Add expense" },
  { opener: "Ask before ending", role: "alertdialog", name: "Cancel this invite?" },
  { opener: "Day Today", role: "dialog", name: "Choose a day" },
  { opener: "Who paid: Everyone", role: "menu", name: "Who paid: Everyone" },
] as const;

function findButton(name: string) {
  return getPage().getByRole("button", { name, exact: true });
}

// The focus and the history follow a moment after the overlay is gone.
async function waitForFocus(name: string) {
  await getPage().waitForFunction((text) => {
    const focused = document.activeElement;
    return focused?.textContent === text || focused?.getAttribute("aria-label") === text;
  }, name);
}

async function waitForDepth(depth: number) {
  await getPage().waitForFunction(
    (wanted) => (window.history.state?.overlayDepth ?? 0) === wanted,
    depth,
  );
}

test.each(OVERLAYS)(
  "$opener: Escape closes it and gives the focus back",
  async ({ opener, role, name }) => {
    const page = getPage();
    await findButton(opener).focus();
    await page.keyboard.press("Enter");
    const overlay = page.getByRole(role, { name });
    await overlay.waitFor();
    expect(await overlay.evaluate((panel) => panel.contains(document.activeElement))).toBe(true);

    await page.keyboard.press("Escape");
    await overlay.waitFor({ state: "detached" });
    await waitForFocus(opener === "Day Today" ? "Today" : opener);
  },
  30_000,
);

test.each(OVERLAYS.flatMap((overlay) => ["Light", "Dark"].map((theme) => ({ ...overlay, theme }))))(
  "$opener on a phone in $theme: axe finds no mistake, and everything fits",
  async ({ opener, role, name, theme }) => {
    const page = getPage();
    await page.setViewportSize(PHONE);
    await page.getByRole("radio", { name: theme }).click();
    await page.getByRole("radio", { name: "Right to left" }).click();
    await findButton(opener).click();
    const overlay = page.getByRole(role, { name });
    await overlay.waitFor();

    const { violations } = await new AxeBuilder({ page }).include(`[role=${role}]`).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);

    const box = await overlay.boundingBox();
    if (!box) throw new Error("The overlay is not visible");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(PHONE.width);
    expect(box.y + box.height).toBeLessThanOrEqual(PHONE.height);

    const tooSmall = await overlay.evaluate((panel) =>
      [...panel.querySelectorAll("button, input, [role^=menuitem]")].flatMap((control) => {
        const { width, height } = (control.closest("label") ?? control).getBoundingClientRect();
        return width < 44 || height < 44 ? [`${control.outerHTML.slice(0, 80)}`] : [];
      }),
    );
    expect(tooSmall).toEqual([]);
  },
  30_000,
);

test("a tap outside closes a sheet but not a question", async () => {
  const page = getPage();
  await findButton("Sheet").click();
  const sheet = page.getByRole("dialog", { name: "Choose a category" });
  await sheet.waitFor();
  await page.waitForTimeout(200);
  await page.mouse.click(5, 5);
  await sheet.waitFor({ state: "detached" });

  await findButton("Ask").click();
  const question = page.getByRole("alertdialog");
  await question.waitFor();
  // Radix notices taps outside only a moment after opening.
  await page.waitForTimeout(200);
  await page.mouse.click(5, 5);
  // Long enough for the tap to have closed it.
  await page.waitForTimeout(200);
  expect(await question.count()).toBe(1);
}, 30_000);

test("a question starts on the safe answer", async () => {
  await findButton("Ask before ending").click();
  await getPage().getByRole("alertdialog").waitFor();
  await waitForFocus("Keep it");
}, 30_000);

test("the back button closes only the newest overlay and stays on the page", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  const address = page.url();
  await findButton("Open the form").click();
  await waitForDepth(1);
  await findButton("More").click();
  await waitForDepth(2);

  const form = page.getByRole("dialog", { name: "Add expense" });
  const categories = page.getByRole("dialog", { name: "Choose a category" });
  await page.goBack();
  await categories.waitFor({ state: "detached" });
  expect(await form.count()).toBe(1);
  await page.goBack();
  await form.waitFor({ state: "detached" });
  expect(page.url()).toBe(address);
  await waitForDepth(0);
}, 30_000);

test("closing with a button leaves nothing behind for the back button", async () => {
  const page = getPage();
  for (let round = 0; round < 3; round += 1) {
    await findButton("Dialog").click();
    await waitForDepth(1);
    await findButton("Close").click();
    await waitForDepth(0);
  }
  // Otherwise a person would have to go back several times to leave the page.
  await page.goBack();
  expect(page.url()).toBe("about:blank");
}, 30_000);

test("the form keeps what was typed when a phone is turned", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  await findButton("Open the form").click();
  const amount = page.getByRole("textbox", { name: "Amount" });
  await amount.waitFor();
  // Ready to type, without a tap.
  await page.keyboard.type("34.20");
  const form = page.getByRole("dialog", { name: "Add expense" });
  expect((await form.boundingBox())?.width).toBe(PHONE.width);

  await page.setViewportSize({ width: 932, height: 430 });
  await page.waitForFunction(
    () => (document.querySelector("[role=dialog]")?.clientWidth ?? 0) < 600,
  );
  expect(await amount.inputValue()).toBe("34.20");
}, 30_000);

test("the action stays in view while a long sheet or form scrolls", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 360, height: 420 });
  await findButton("Open the form").click();
  const save = findButton("Save");
  await save.waitFor();
  const box = await save.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(420);

  const refund = page.getByRole("switch", { name: "Refund" });
  await refund.click();
  expect(await refund.isChecked()).toBe(true);
}, 30_000);

test("a select opens a sheet on a phone", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  await findButton("Paid by Alex").click();
  const sheet = page.getByRole("dialog", { name: "Paid by" });
  await sheet.waitFor();
  expect(await sheet.getByRole("button", { name: "Alex", pressed: true }).count()).toBe(1);

  await sheet.getByRole("button", { name: "Sam" }).click();
  await sheet.waitFor({ state: "detached" });
  expect(await findButton("Paid by Sam").count()).toBe(1);
}, 30_000);

test("a menu marks what is chosen and runs an action", async () => {
  const page = getPage();
  await findButton("Who paid: Everyone").click();
  await page.getByRole("menuitemcheckbox", { name: "Sam" }).click();
  await findButton("Who paid: Sam").click();
  expect(await page.getByRole("menuitemcheckbox", { name: "Sam" }).isChecked()).toBe(true);
  await page.keyboard.press("Escape");
  await page.getByRole("menu").waitFor({ state: "detached" });

  await findButton("Profile").click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByText("Last chosen: Sign out").waitFor();
}, 30_000);
