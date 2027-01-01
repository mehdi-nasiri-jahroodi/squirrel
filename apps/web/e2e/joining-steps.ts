import type { Page } from "playwright";
import { chooseInProfile, homePage } from "./home-page.ts";
import { button, field, fillRegister } from "./sign-in-page.ts";

// What an owner and an invited person do in the tests with the real API.
export const readPath = (page: Page) => page.evaluate(() => location.pathname);
export const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

export async function register(page: Page, email: string) {
  await fillRegister(page, email);
  await button(page, "Create account").click();
}

export async function createHome(page: Page, name: string) {
  await heading(page, "Set up your home").waitFor();
  await field(page, "Name").fill(name);
  await page.getByLabel("Currency", { exact: true }).click();
  await page.getByRole("option", { name: "Euro, EUR" }).click();
  await button(page, "Create home").click();
  await homePage(page, name).waitFor();
}

export async function inviteSam(page: Page) {
  await chooseInProfile(page, "People");
  await button(page, "Invite someone").click();
  await field(page, "Name").fill("Sam");
  await button(page, "Create link").click();
  return page.getByRole("textbox", { name: "Invite link" }).inputValue();
}
