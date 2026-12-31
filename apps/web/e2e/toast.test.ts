import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();

const findUndo = (page: Page) => page.getByRole("button", { name: "Undo", exact: true });

// Reads what has the focus, by its name or its text.
const readFocus = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    return element?.getAttribute("aria-label") ?? element?.textContent;
  });

test("a message offers undo and then leaves", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Message with undo" }).click();
  await page.getByText("€34.20 saved", { exact: true }).first().waitFor();
  // With the page around it, because the message takes its place in it.
  const { violations } = await new AxeBuilder({ page })
    // The sample pages in frames have a place for messages too. frame.test.ts checks them.
    .exclude("iframe")
    .analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  const undo = findUndo(page);
  expect((await undo.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await undo.click();
  await page.getByText("Undone: 1").waitFor();
  await undo.waitFor({ state: "detached" });
}, 30_000);

test("a new message takes the place of the one before", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Message with undo" }).click();
  await findUndo(page).waitFor();
  await page.getByRole("button", { name: "Short message" }).click();
  await page.getByText("Link copied", { exact: true }).first().waitFor();
  expect(await findUndo(page).count()).toBe(0);
}, 30_000);

test("a message can be used while a dialog is open", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Message with undo" }).click();
  await findUndo(page).waitFor();
  await page.getByRole("button", { name: "Dialog", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Invite Sam" });
  await dialog.waitFor();
  await page.waitForTimeout(200);

  await page.getByText("Undo", { exact: true }).click();
  await page.getByText("Undone: 1").waitFor({ state: "attached" });
  expect(await dialog.count()).toBe(1);
}, 30_000);

test("a message stays exactly 8 seconds, and a new one starts its own time", async () => {
  const page = getPage();
  await page.clock.install({ time: new Date("2030-01-01T10:00:00") });
  await page.clock.pauseAt(new Date("2030-01-01T10:01:00"));
  await page.getByRole("button", { name: "Message with undo" }).click();
  await findUndo(page).waitFor();
  await page.clock.runFor(6000);
  await page.getByRole("button", { name: "Short message" }).click();
  const message = page.getByRole("listitem").filter({ hasText: "Link copied" });
  await message.waitFor();
  await page.clock.runFor(7900);
  // Time for the page to take it away, if it wanted to.
  await page.waitForTimeout(200);
  expect(await message.count()).toBe(1);
  await page.clock.runFor(200);
  await message.waitFor({ state: "detached" });
}, 30_000);

test("undo can show a message of its own", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Message with undo" }).click();
  await findUndo(page).click();
  await page.getByRole("listitem").filter({ hasText: "Expense removed" }).waitFor();
  await page.waitForTimeout(200);
  await page.getByRole("button", { name: "Hide Expense removed" }).click();
  await page.getByRole("button", { name: "Hide Expense removed" }).waitFor({ state: "detached" });
}, 30_000);

test("the keyboard reaches undo from an open dialog and comes back", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Message with undo" }).click();
  await findUndo(page).waitFor();
  await page.getByRole("button", { name: "Dialog", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Invite Sam" });
  await dialog.waitFor();
  await page.keyboard.press("Tab");
  const before = await readFocus(page);

  await page.keyboard.press("F8");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  expect(await readFocus(page)).toBe("Undo");
  await page.keyboard.press("Enter");
  await page.getByText("Undone: 1").waitFor({ state: "attached" });
  expect(await dialog.count()).toBe(1);
  expect(await readFocus(page)).toBe(before);

  // The dialog still keeps the focus inside.
  for (let count = 0; count < 8; count++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((panel) => panel.contains(document.activeElement))).toBe(true);
  }
}, 30_000);

test("the focus returns to its place when a message is closed", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Short message" }).click();
  await page.getByRole("button", { name: "Hide Link copied" }).waitFor();
  await page.keyboard.press("F8");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Hide Link copied" }).waitFor({ state: "detached" });
  expect(await readFocus(page)).toBe("Short message");
}, 30_000);

test("a message leaves the buttons of a dialog free on a low screen", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.getByRole("button", { name: "Message with undo" }).click();
  const message = page.getByRole("listitem").filter({ hasText: "€34.20 saved" });
  await message.waitFor();
  await page.getByRole("button", { name: "Open the form" }).click();
  const panel = await page.getByRole("dialog").boundingBox();
  const box = await message.boundingBox();
  if (!panel || !box) throw new Error("The dialog or the message is not visible");
  expect(box.x + box.width).toBeLessThanOrEqual(panel.x);
}, 30_000);
