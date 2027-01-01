import type { Locator, Page } from "playwright";

export const PASSWORD = "invented-password";

export const hasFocus = (element: Locator) =>
  element.evaluate((node) => node === document.activeElement);
export const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

export async function fillRegister(page: Page, email: string) {
  await field(page, "Name").fill("Alex Example");
  await field(page, "Email").fill(email);
  await field(page, "Password").fill(PASSWORD);
  await field(page, "Repeat password").fill(PASSWORD);
}
