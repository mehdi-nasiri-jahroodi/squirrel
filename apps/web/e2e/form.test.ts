import { expect, test } from "bun:test";
import type { Locator } from "playwright";
import { openKitchenSink } from "./open-kitchen-sink.ts";

const getPage = openKitchenSink();

const hasFocus = (element: Locator) => element.evaluate((node) => node === document.activeElement);

async function openForm() {
  const page = getPage();
  await page.getByRole("button", { name: "Open the form" }).click();
  const form = page.getByRole("dialog", { name: "Add expense" });
  const amount = form.getByRole("textbox", { name: "Amount" });
  await amount.waitFor();
  return {
    page,
    form,
    amount,
    note: form.getByRole("textbox", { name: "Shop or note" }),
    save: form.getByRole("button", { name: "Save" }),
    category: form.getByRole("group", { name: "Category" }),
    groceries: form.getByRole("button", { name: "Groceries" }),
  };
}

test("saving without an amount shows the error and puts the focus there", async () => {
  const { form, amount, groceries, save } = await openForm();
  expect(await form.getByText("This is needed.").count()).toBe(0);
  await groceries.click();
  await save.click();
  await form.getByText("This is needed.").waitFor();
  expect(await amount.getAttribute("aria-invalid")).toBe("true");
  expect(await hasFocus(amount)).toBe(true);

  // The error leaves as soon as it is corrected.
  await getPage().keyboard.type("5");
  await form.getByText("This is needed.").waitFor({ state: "detached" });
}, 30_000);

test("letters, spaces and a minus never get into an amount, everything else stays visible", async () => {
  const { page, amount } = await openForm();
  expect(await amount.getAttribute("placeholder")).toBe("0.00");
  await page.keyboard.type("-1a 2,50.");
  expect(await amount.inputValue()).toBe("12,50.");
}, 30_000);

const HINT = "Write thousands without a separator, such as 1250.";

test("a third decimal does not appear, and a quiet hint says why until the amount changes", async () => {
  const { page, form, amount } = await openForm();
  const hint = form.getByRole("status");
  expect(await hint.innerText()).toBe("");
  await page.keyboard.type("1,250");
  expect(await amount.inputValue()).toBe("1,25");
  await hint.getByText(HINT).waitFor();
  expect(await amount.getAttribute("aria-invalid")).toBeNull();
  const described = (await amount.getAttribute("aria-describedby")) ?? "";
  expect(described).toBe((await hint.getAttribute("id")) ?? "missing");

  await page.keyboard.press("Backspace");
  expect(await amount.inputValue()).toBe("1,2");
  expect(await hint.innerText()).toBe("");
}, 30_000);

test("a pasted 1,250 never becomes another amount", async () => {
  const { page, form, amount } = await openForm();
  const paste = (text: string) => page.keyboard.insertText(text);
  await paste("1,250");
  expect(await amount.inputValue()).toBe("");
  await form.getByText(HINT).waitFor();
  await paste("1 250");
  expect(await amount.inputValue()).toBe("1250");
  expect(await form.getByText(HINT).count()).toBe(0);
}, 30_000);

test("a pasted minus is refused with a hint, until Refund is on", async () => {
  const { page, form, amount } = await openForm();
  const hint = form.getByText("For money back, turn on Refund.");
  await page.keyboard.insertText("-€25");
  await hint.waitFor();
  expect(await amount.inputValue()).toBe("");
  const refund = form.getByRole("switch", { name: "Refund" });
  expect(await refund.isChecked()).toBe(false);

  await refund.click();
  await hint.waitFor({ state: "detached" });
  await amount.focus();
  await page.keyboard.insertText("-€25");
  expect(await amount.inputValue()).toBe("25");
}, 30_000);

test("nothing is red before the first try to save", async () => {
  const { form, amount, note } = await openForm();
  await amount.fill("1.2.3");
  await note.click();
  await note.fill("x".repeat(41));
  await amount.click();
  expect(await form.locator("[aria-invalid=true]").count()).toBe(0);
}, 30_000);

test.each([
  { typed: "1.2.3", error: "This is not an amount." },
  { typed: "1000000000", error: "This amount is too large." },
])(
  "an amount of $typed is refused in words",
  async ({ typed, error }) => {
    const { form, amount, save } = await openForm();
    await amount.fill(typed);
    await save.click();
    await form.getByText(error).waitFor();
  },
  30_000,
);

test("the first field with an error gets the focus, not a correct one before it", async () => {
  const { form, amount, groceries, note, save } = await openForm();
  await groceries.click();
  await amount.fill("12.50");
  await note.fill("x".repeat(41));
  await save.click();
  await form.getByText("This text is too long.").waitFor();
  expect(await hasFocus(note)).toBe(true);
}, 30_000);

test("Enter saves once, shows that it is saving, and the next form is empty", async () => {
  const { page, form, amount, groceries, save } = await openForm();
  await groceries.click();
  await page.evaluate(() => {
    const list = document.body;
    let count = 0;
    new MutationObserver((changes) => {
      for (const { addedNodes } of changes) {
        for (const node of addedNodes) {
          if (node instanceof HTMLLIElement && node.textContent?.includes("saved")) count += 1;
        }
      }
      document.body.dataset.saved = `${count}`;
    }).observe(list, { childList: true, subtree: true });
  });
  await amount.fill("12.50");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  expect(await save.getAttribute("aria-busy")).toBe("true");
  await form.waitFor({ state: "detached" });
  await page.getByRole("listitem").filter({ hasText: "€12.50 saved" }).waitFor();
  // Longer than a second save would take.
  await page.waitForTimeout(900);
  expect(await page.evaluate(() => document.body.dataset.saved)).toBe("1");

  expect(await (await openForm()).amount.inputValue()).toBe("");
}, 30_000);

test("a choice in the form is kept and shown", async () => {
  const { page, form } = await openForm();
  await form.getByRole("button", { name: "Car" }).click();
  await form.getByRole("button", { name: "More" }).click();
  const categories = page.getByRole("dialog", { name: "Choose a category" });
  expect(await categories.getByRole("radio", { name: "Car" }).isChecked()).toBe(true);
}, 30_000);

test("a missing category is said beside the chips and gets the focus", async () => {
  const { form, amount, category, groceries, save } = await openForm();
  await amount.fill("5");
  await save.click();
  await category.getByText("This is needed.").waitFor();
  expect(await hasFocus(category)).toBe(true);
  await groceries.click();
  await form.getByText("This is needed.").waitFor({ state: "detached" });
}, 30_000);

test("a rule about several fields is said above them and leaves once it is kept", async () => {
  const { form, amount, groceries, note, save } = await openForm();
  await amount.fill("5");
  await groceries.click();
  await form.getByRole("switch", { name: "Refund" }).click();
  await save.click();
  const problem = form.getByRole("alert");
  await problem.getByText("Something in this form is not right.").waitFor();
  expect(await hasFocus(problem)).toBe(true);
  await note.fill("Shoes");
  await problem.waitFor({ state: "detached" });
}, 30_000);

test("a failed save says so, keeps what was typed, and can be tried again", async () => {
  const { page, form, amount, groceries, note, save } = await openForm();
  await amount.fill("5");
  await groceries.click();
  await note.fill("offline");
  await save.click();
  const problem = form.getByRole("alert");
  await problem.getByText("This could not be saved.").waitFor();
  expect(await hasFocus(problem)).toBe(true);
  expect(await amount.inputValue()).toBe("5");

  await note.fill("online");
  await save.click();
  await form.waitFor({ state: "detached" });
  await page.getByRole("listitem").filter({ hasText: "€5.00 saved" }).waitFor();
}, 30_000);

test("a save that fails after the form was closed is still said", async () => {
  const { page, form, amount, groceries, note, save } = await openForm();
  await amount.fill("5");
  await groceries.click();
  await note.fill("offline");
  await save.click();
  await form.getByRole("button", { name: "Close" }).click();
  await page.getByRole("listitem").filter({ hasText: "This could not be saved." }).waitFor();
}, 30_000);

test("a form that is opened again is new, without old text or old errors", async () => {
  const first = await openForm();
  await first.amount.fill("1.2.3");
  await first.save.click();
  await first.form.getByText("This is not an amount.").waitFor();
  await first.form.getByRole("button", { name: "Close" }).click();
  await first.form.waitFor({ state: "detached" });

  const { form, amount } = await openForm();
  expect(await amount.inputValue()).toBe("");
  await amount.fill("1.2.");
  expect(await form.locator("[aria-invalid=true], [data-invalid]").count()).toBe(0);
}, 30_000);

test("a slow save does not close a form that was opened after it", async () => {
  const first = await openForm();
  await first.amount.fill("5");
  await first.groceries.click();
  await first.save.click();
  await first.form.getByRole("button", { name: "Close" }).click();
  await first.form.waitFor({ state: "detached" });

  const { page, amount } = await openForm();
  await amount.fill("77");
  await page.getByRole("listitem").filter({ hasText: "€5.00 saved" }).waitFor();
  await page.waitForTimeout(300);
  expect(await amount.inputValue()).toBe("77");
}, 30_000);

test.each([{ width: 360 }, { width: 1280 }])(
  "a select in a form keeps the choice at $width px",
  async ({ width }) => {
    const { page, form } = await openForm();
    await page.setViewportSize({ width, height: 800 });
    await form.getByLabel("Paid by").click();
    await page
      .getByRole(width === 360 ? "button" : "option", { name: "Sam", exact: true })
      .last()
      .click();
    await form.getByLabel("Paid by").getByText("Sam").waitFor();
  },
  30_000,
);

test.each([{ width: 360 }, { width: 1280 }])(
  "a select with an error says so and gets the focus at $width px",
  async ({ width }) => {
    const { page, form, amount, groceries, save } = await openForm();
    await page.setViewportSize({ width, height: 800 });
    await amount.fill("5");
    await groceries.click();
    await form.getByLabel("Paid by").click();
    await page
      .getByRole(width === 360 ? "button" : "option", { name: "Someone else" })
      .last()
      .click();
    await form.getByRole("textbox", { name: "Shop or note" }).fill("x".repeat(41));
    await save.click();
    await form.getByText("This is not valid.").waitFor();
    expect(await hasFocus(form.getByLabel("Paid by"))).toBe(true);
  },
  30_000,
);
