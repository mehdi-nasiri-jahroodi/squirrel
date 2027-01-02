import type { Page } from "playwright";
import { button } from "./sign-in-page.ts";

// The page a home opens with, on every device.
export const homePage = (page: Page, home: string) =>
  page.getByRole("main", { name: `Expenses, ${home}`, exact: true });

// In the menu under the profile icon, in a wide window.
export async function chooseInProfile(page: Page, option: "People" | "Sign out") {
  await button(page, "Profile").click();
  await page.getByRole("menuitem", { name: option }).click();
}
