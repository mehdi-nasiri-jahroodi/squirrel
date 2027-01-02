import type { Page } from "playwright";

// The first row of the table, for a new expense.
export const entryRow = (page: Page) => page.getByRole("group", { name: "Add expense" });
export const inEntry = (page: Page, name: "Shop or note" | "Amount") =>
  entryRow(page).getByRole("textbox", { name, exact: true });
export const entryChoice = (page: Page, name: "Category" | "Paid by" | "For whom") =>
  entryRow(page).getByRole("combobox", { name, exact: true });
export const entryDate = (page: Page) => entryRow(page).getByRole("button", { name: /^Date/ });
export const entryButton = (page: Page, name: string) =>
  entryRow(page).getByRole("button", { name, exact: true });

export async function chooseInEntry(
  page: Page,
  name: Parameters<typeof entryChoice>[1],
  option: string,
) {
  await entryChoice(page, name).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await page.getByRole("listbox").waitFor({ state: "detached" });
}

export async function fillEntry(page: Page, note: string, amount: string, category = "Car") {
  await chooseInEntry(page, "Category", category);
  await inEntry(page, "Shop or note").fill(note);
  await inEntry(page, "Amount").fill(amount);
}

// The first field to fill in, where the next expense starts.
export const waitForFocusOnCategory = (page: Page) =>
  page.waitForFunction(() => {
    const active = document.activeElement;
    return active?.matches("[role=group] [role=combobox]") && active.textContent === "Choose";
  });
