import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();

test("a loading button ignores clicks but keeps the focus", async () => {
  const page = getPage();
  const saving = page.getByRole("button", { name: "Saving", exact: true });
  const clicks = page.getByText(/^Clicks:/);

  await saving.focus();
  await page.keyboard.press("Enter");
  expect(await saving.evaluate((button) => button === document.activeElement)).toBe(true);
  expect(await clicks.textContent()).toBe("Clicks: 0");

  await page.getByRole("button", { name: "Count" }).click();
  expect(await clicks.textContent()).toBe("Clicks: 1");
}, 30_000);

test("a chosen chip says so to screen readers", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Car", exact: true }).click();

  expect(await page.getByRole("button", { name: "Car", pressed: true }).count()).toBe(1);
  expect(
    await page.getByRole("button", { name: "Groceries", exact: true, pressed: false }).count(),
  ).toBe(1);
}, 30_000);

test.each([
  { direction: "Left to right", key: "ArrowRight" },
  { direction: "Right to left", key: "ArrowLeft" },
])(
  "$direction, $key goes to the next choice",
  async ({ direction, key }) => {
    const page = getPage();
    await page.getByRole("radio", { name: direction }).click();

    // Of three choices: with two, both keys would lead to the other one.
    await page.getByRole("radio", { name: "System" }).focus();
    // Radix chooses while the key is down, so it is held as long as a person does.
    await page.keyboard.press(key, { delay: 50 });
    expect(await page.getByRole("radio", { name: "Light" }).isChecked()).toBe(true);
  },
  30_000,
);

test("a field tells screen readers about its help text and its error", async () => {
  const page = getPage();
  const readDescription = (name: string) =>
    page.getByRole("textbox", { name }).evaluate((input) => {
      const id = input.getAttribute("aria-describedby");
      return id && document.getElementById(id)?.textContent;
    });
  expect(await readDescription("Shop")).toBe("Optional");

  const name = page.getByRole("textbox", { name: "Home name" });
  expect(await name.getAttribute("aria-invalid")).toBeNull();
  await name.fill("");
  expect(await name.getAttribute("aria-invalid")).toBe("true");
  expect(await readDescription("Home name")).toBe("Enter a name");
}, 30_000);

test("a tap on the label of a field reaches the field", async () => {
  const page = getPage();
  const label = page.getByText("Home name", { exact: true });
  await label.scrollIntoViewIfNeeded();
  const box = await label.boundingBox();
  if (!box) throw new Error("The label is not visible");

  await page.mouse.click(box.x + 20, box.y + box.height / 2);
  const name = page.getByRole("textbox", { name: "Home name" });
  expect(await name.evaluate((input) => input === document.activeElement)).toBe(true);
}, 30_000);

test("a long amount stays inside a small phone", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 360, height: 800 });
  const amount = page.getByRole("textbox", { name: "Amount", exact: true });

  for (const typed of ["1", "888888", "8888888", "888888.88", "8888888.88", "888888888.88"]) {
    await amount.fill(typed);
    const { shown, needed } = await amount.evaluate((input) => ({
      shown: input.clientWidth,
      needed: input.scrollWidth,
    }));
    expect({ typed, fits: needed <= shown }).toEqual({ typed, fits: true });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
}, 30_000);

test("clearing the search empties it and returns to it", async () => {
  const page = getPage();
  const search = page.getByRole("searchbox", { name: "Search expenses" });
  await search.fill("shoes");
  await page.getByRole("button", { name: "Clear" }).click();

  expect(await search.inputValue()).toBe("");
  expect(await search.evaluate((input) => input === document.activeElement)).toBe(true);
}, 30_000);

test("a select works with the keyboard alone", async () => {
  const page = getPage();
  const paidBy = page.getByRole("combobox", { name: "Paid by" });
  await paidBy.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Alex" }).waitFor();
  // Only the list: Radix hides the rest of the page from screen readers while it is open.
  const { violations } = await new AxeBuilder({ page }).include("[role=listbox]").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  await page.keyboard.press("Escape");
  await page.getByRole("listbox").waitFor({ state: "detached" });
  expect(await paidBy.textContent()).toBe("Alex");
  // The focus comes back a moment after the list is gone.
  await page.waitForFunction(() => document.activeElement?.role === "combobox");

  await page.keyboard.press("Enter");
  const highlighted = page.locator("[role=option][data-highlighted]");
  await highlighted.filter({ hasText: "Alex" }).waitFor();
  await page.keyboard.press("ArrowDown");
  await highlighted.filter({ hasText: "Sam" }).waitFor();
  await page.keyboard.press("Enter");
  await page.getByRole("listbox").waitFor({ state: "detached" });
  expect(await paidBy.textContent()).toBe("Sam");
}, 30_000);

test("a picker field says its label and its value", async () => {
  expect(await getPage().getByRole("button", { name: "Date Today" }).count()).toBe(1);
}, 30_000);

test("a tap anywhere on its row changes a switch", async () => {
  const page = getPage();
  const refund = page.getByRole("switch", { name: "Refund" });
  await page.getByText("Refund", { exact: true }).click();
  expect(await refund.isChecked()).toBe(true);
  await refund.click();
  expect(await refund.isChecked()).toBe(false);
}, 30_000);

test("everything that can be tapped is at least 44 px high and wide", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 360, height: 800 });

  const tooSmall = await page.evaluate(() =>
    [...document.querySelectorAll("button, input, textarea")].flatMap((control) => {
      // Some buttons are only for a wide window.
      if (!control.checkVisibility()) return [];
      // Inside a label, the whole label can be tapped.
      const { width, height } = (control.closest("label") ?? control).getBoundingClientRect();
      return width < 44 || height < 44
        ? [`${control.outerHTML.slice(0, 80)} ${width}x${height}`]
        : [];
    }),
  );
  expect(tooSmall).toEqual([]);
}, 30_000);

test("the button that shows a password keeps what was typed and is 44 px or more", async () => {
  const page = getPage();
  const password = page.getByRole("textbox", { name: "Password", exact: true });
  const show = page.getByRole("button", { name: "Show Password" });
  const box = await show.boundingBox();
  expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);

  await show.click();
  expect(await password.getAttribute("type")).toBe("text");
  expect(await password.inputValue()).toBe("invented-password");
}, 30_000);

test("on a phone, a wrong field that opens something has a red border", async () => {
  const page = getPage();
  await page.setViewportSize({ width: 360, height: 740 });
  const readBorder = (label: string) =>
    page
      .getByLabel(label, { exact: true })
      .first()
      .evaluate((control) => getComputedStyle(control).borderTopColor);

  expect(await readBorder("For whom")).not.toBe(await readBorder("Paid by"));
}, 30_000);
