import { expect, test } from "bun:test";
import type { Locator } from "playwright";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();
const ROUND = ["20px", "20px", "20px", "20px"];
const FIRST = ["20px", "20px", "6px", "6px"];
const MIDDLE = ["6px", "6px", "6px", "6px"];
const LAST = ["6px", "6px", "20px", "20px"];
const PHONE = { width: 360, height: 740 };

function readCorners(surface: Locator) {
  return surface.evaluate((element) => {
    const style = getComputedStyle(element);
    return [
      style.borderStartStartRadius,
      style.borderStartEndRadius,
      style.borderEndStartRadius,
      style.borderEndEndRadius,
    ];
  });
}

test("the rows of a list share their corners", async () => {
  const page = getPage();
  const first = page.getByRole("button", { name: /^Supermarket ./ });
  const middle = page.getByRole("button", { name: /^Returned shoes ./ });
  const last = page.getByRole("button", { name: "Add one" });
  expect(await readCorners(first)).toEqual(FIRST);
  expect(await readCorners(middle)).toEqual(MIDDLE);
  expect(await readCorners(last)).toEqual(LAST);
}, 30_000);

test("fields in a group share their corners, a field alone is round", async () => {
  const page = getPage();
  expect(await readCorners(page.getByRole("textbox", { name: "Home name" }))).toEqual(ROUND);

  await page.getByRole("button", { name: "Open the form" }).click();
  expect(await readCorners(page.getByRole("combobox", { name: "Paid by" }))).toEqual(FIRST);
  expect(await readCorners(page.getByRole("textbox", { name: "Shop or note" }))).toEqual(MIDDLE);
}, 30_000);

test("a row opens with the keyboard and says all it shows", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Rent Day 1, monthly €900.00" }).focus();
  await page.keyboard.press("Enter");
  await page.getByText("Opened: Rent").waitFor();
}, 30_000);

test("a heading sorts the table and says how it is sorted", async () => {
  const page = getPage();
  const table = page.getByRole("table", { name: "Expenses in January" });
  const amount = table.getByRole("columnheader", { name: "Amount" });
  const readNames = () => table.getByRole("rowheader").allTextContents();
  expect(await amount.getAttribute("aria-sort")).toBe("none");

  await amount.getByRole("button").click();
  expect(await amount.getAttribute("aria-sort")).toBe("ascending");
  const arrow = amount.locator("span");
  // The drawing points down, so half a turn points up.
  expect(await arrow.evaluate((icon) => getComputedStyle(icon).rotate)).toBe("180deg");
  expect(await readNames()).toEqual(["Returned shoes", "Pizza", "Supermarket", "Fuel"]);

  await amount.getByRole("button").click();
  expect(await amount.getAttribute("aria-sort")).toBe("descending");
  expect(await arrow.evaluate((icon) => getComputedStyle(icon).rotate)).toBe("none");
  expect(await readNames()).toEqual(["Fuel", "Supermarket", "Pizza", "Returned shoes"]);
}, 30_000);

test.each(["Left to right", "Right to left"])(
  "%s, the first column stays in view while a wide table scrolls with the keyboard",
  async (direction) => {
    const page = getPage();
    await page.setViewportSize(PHONE);
    await page.getByRole("radio", { name: direction }).click();
    const region = page.getByRole("region", { name: "Spending by month" });
    const rent = region.getByRole("rowheader", { name: "Rent" });
    const before = await rent.boundingBox();

    // Chrome reaches everything that scrolls by itself, Safari only with this.
    expect(await region.getAttribute("tabindex")).toBe("0");
    await region.focus();
    await page.keyboard.press(direction === "Left to right" ? "ArrowRight" : "ArrowLeft");
    await page.waitForFunction(
      () => Math.abs(document.querySelector("[role=region]")?.scrollLeft ?? 0) > 20,
    );
    expect((await rent.boundingBox())?.x).toBe(before?.x ?? Number.NaN);
  },
  30_000,
);

test("muted text on a colored card takes the color of the card's text", async () => {
  const label = getPage().getByText("Left this month", { exact: true });
  expect(await label.evaluate((text) => getComputedStyle(text).color)).toBe("rgb(255, 255, 255)");
}, 30_000);

test("screen readers hear a name, not the letter of the avatar", async () => {
  const letter = getPage().getByText("S", { exact: true });
  expect(await letter.getAttribute("aria-hidden")).toBe("true");
}, 30_000);

test("the row for adding stands below the titles and stays there when sorted", async () => {
  const table = getPage().getByRole("table", { name: "Expenses in January" });
  await table.getByRole("button", { name: "Amount" }).click();
  const rows = table.getByRole("row");
  expect(await rows.nth(0).textContent()).toContain("Expense");
  await rows.nth(1).getByPlaceholder("What did you buy?").waitFor();
}, 30_000);

test("a row of the table opens with a click anywhere and with the keyboard", async () => {
  const page = getPage();
  const table = page.getByRole("table", { name: "Expenses in January" });
  await table.getByText("€68.00").click();
  await page.getByText("Opened from the table: Fuel").waitFor();
  await table.getByRole("button", { name: "Pizza" }).focus();
  await page.keyboard.press("Enter");
  await page.getByText("Opened from the table: Pizza").waitFor();
  // What is typed in the first row opens nothing.
  await table.getByRole("textbox", { name: "Name of the new expense" }).click();
  await page.getByText("Opened from the table: Pizza").waitFor();
}, 30_000);

test("the last choice of a radio group in a form is round at the end", async () => {
  const last = getPage().getByRole("radio", { name: /^Another month/ });
  expect(await readCorners(last)).toEqual(LAST);
}, 30_000);

test("a long word does not make a list wider than a phone", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  const row = page.getByRole("listitem").filter({ hasText: "Krankenversicherungskarte" });
  expect((await row.boundingBox())?.width).toBe(PHONE.width - 32);
  expect(await row.evaluate((item) => item.scrollWidth <= item.clientWidth)).toBe(true);
}, 30_000);

test("the focus ring can be seen on every control", async () => {
  const page = getPage();
  await page.getByRole("button", { name: "Open the form" }).click();
  await page.getByRole("switch", { name: "Refund" }).click();
  // From here on, the browser shows the focus as for a person who uses the keyboard.
  await page.keyboard.press("Tab");

  const readHidden = () =>
    page.evaluate(() => {
      const root = document.querySelector("[role=dialog]") ?? document;
      const controls = root.querySelectorAll<HTMLElement>(".focus-ring:not(:disabled)");
      // What only a phone shows cannot take the focus here.
      const shown = [...controls].filter((control) => control.checkVisibility());
      return shown.flatMap((control) => {
        control.focus();
        const { outlineColor, outlineOffset, outlineWidth, backgroundColor } =
          getComputedStyle(control);
        // A ring on top of the control needs another color than the control.
        const isCovered = outlineOffset.startsWith("-") && outlineColor === backgroundColor;
        const isMissing = outlineColor === "rgba(0, 0, 0, 0)" || outlineWidth !== "2px";
        return isCovered || isMissing ? [control.outerHTML.slice(0, 120)] : [];
      });
    });
  expect(await readHidden()).toEqual([]);

  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  expect(await readHidden()).toEqual([]);

  // Filled controls inside a surface keep the ring outside.
  const add = page.getByRole("button", { name: "Add this expense" });
  expect(await add.evaluate((button) => getComputedStyle(button).outlineOffset)).toBe("2px");
}, 30_000);

test("controls on a colored card keep their own text color", async () => {
  const page = getPage();
  const readColor = (text: string) =>
    page.getByText(text, { exact: true }).evaluate((element) => getComputedStyle(element).color);

  expect(await readColor("Disabled on a card")).toBe("rgb(95, 92, 107)");
  expect(await readColor("Place")).toBe("rgb(95, 92, 107)");
  expect(await readColor("Row on a card")).toBe("rgb(35, 34, 46)");
  expect(await readColor("Switch on a card")).toBe("rgb(35, 34, 46)");
  // This one has no surface of its own.
  expect(await readColor("Help on the card")).toBe("rgb(255, 255, 255)");
}, 30_000);

test("a long negative amount fits in a card on a phone, with the minus in front", async () => {
  const page = getPage();
  await page.setViewportSize(PHONE);
  await page.getByRole("radio", { name: "Right to left" }).click();
  const amount = page.getByText("-€999,999,999.99", { exact: true });
  const { fits, minus, lastDigit } = await amount.evaluate((element) => {
    const text = element.firstChild;
    const card = element.closest(".bg-brand");
    if (!text || !card) throw new Error("The amount is not on a card");
    const readStart = (index: number) => {
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + 1);
      return range.getBoundingClientRect().x;
    };
    return {
      fits: element.getBoundingClientRect().width <= card.clientWidth - 48,
      minus: readStart(0),
      lastDigit: readStart((text.textContent?.length ?? 1) - 1),
    };
  });
  expect(fits).toBe(true);
  expect(minus).toBeLessThan(lastDigit);
}, 30_000);

test("the total of a table is a row title", async () => {
  const table = getPage().getByRole("table", { name: "Spending by month" });
  expect(await table.getByRole("rowheader", { name: "Total" }).count()).toBe(1);
}, 30_000);
