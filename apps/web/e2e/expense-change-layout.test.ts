import { AxeBuilder } from "@axe-core/playwright";
import { MAX_DESCRIPTION_LENGTH } from "@squirrel/schemas";
import { expect, test } from "bun:test";
import type { Page } from "playwright";
import {
  amount,
  answerExisting,
  editForm,
  inEditForm,
  lose,
  LUNCH,
  openLunch,
  refuse,
  SAM,
} from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";

// How the form for an existing expense looks and fits in each of its states.
const getPage = openApp();

const BY_SAM = {
  ...LUNCH,
  amountMinor: 99_999_999_999,
  description: "x".repeat(MAX_DESCRIPTION_LENGTH),
  paidBy: SAM.id,
  version: 5,
};

async function check(page: Page) {
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    const box = editForm(page).locator("div.overflow-y-auto");
    expect(await box.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  }
}

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake while changing in $colorScheme, $direction, and everything fits",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openLunch(getPage());
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    await answerExisting(page, [
      lose,
      lose,
      refuse("edit_conflict", 409, BY_SAM),
      refuse("expense_deleted", 410),
    ]);
    await check(page);

    await amount(page).fill("12");
    await inEditForm(page, "Save").click();
    await editForm(page).getByText("We could not find out").waitFor();
    await check(page);

    await inEditForm(page, "Try again").click();
    await inEditForm(page, "Save my change").waitFor();
    await check(page);

    await inEditForm(page, "Save my change").click();
    await editForm(page).getByText("This expense was deleted").waitFor();
    await check(page);
  },
  60_000,
);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake before deleting a changed expense in $colorScheme, $direction, and everything fits",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openLunch(getPage());
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const changed = { ...BY_SAM, categoryId: "car", date: "2026-12-31", forWhom: SAM.id };
    await answerExisting(page, [refuse("edit_conflict", 409, changed)]);
    await inEditForm(page, "Delete").click();
    await inEditForm(page, "Delete expense").waitFor();
    await check(page);
  },
  30_000,
);

test.each([
  { width: 320, height: 568 },
  { width: 1280, height: 740 },
])(
  "Delete is above Save and visible without scrolling at $width px",
  async (size) => {
    await getPage().setViewportSize(size);
    const page = await openLunch(getPage());
    const remove = await inEditForm(page, "Delete").boundingBox();
    const save = await inEditForm(page, "Save").boundingBox();
    const fields = await editForm(page).locator("div.overflow-y-auto").boundingBox();
    if (!remove || !save || !fields) throw new Error("A part of the form is not visible");
    expect(remove.y + remove.height).toBeLessThanOrEqual(save.y + 4);
    expect(save.y + save.height).toBeLessThanOrEqual(size.height);
    expect(fields.y + fields.height).toBeLessThanOrEqual(remove.y + 4);
    // Still room for the fields.
    expect(fields.height).toBeGreaterThan(280);
  },
  30_000,
);

test("neither Add refund nor Delete looks like Save", async () => {
  const page = await openLunch(getPage());
  const readFill = (name: string) =>
    inEditForm(page, name).evaluate((button) => getComputedStyle(button).backgroundColor);
  expect(await readFill("Save")).not.toBe("rgba(0, 0, 0, 0)");
  expect(await readFill("Add refund")).toBe("rgba(0, 0, 0, 0)");
  expect(await readFill("Delete")).toBe("rgba(0, 0, 0, 0)");
}, 30_000);
