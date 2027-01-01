import type { Page } from "playwright";
import { homeId, signInAs } from "./signed-in-as.ts";

// What the tests of the People page share: an invented home with everyone who can be in it.
export const PHONE = { width: 360, height: 740 };
export const HOME = "Oak Street";
const HOME_PATH = `/homes/${homeId(HOME)}`;
export const KIM = { id: "kim", displayName: "Kim", type: "adult", role: "editor" } as const;
const SAM = {
  id: "sam",
  displayName: "Sam",
  type: "adult",
  invitedUntil: "2027-01-23T12:00:00.000Z",
} as const;
export const ROBIN = { id: "robin", displayName: "Robin", type: "adult" } as const;
const MIA = { id: "mia", displayName: "Mia", type: "child" } as const;
const EVERYONE = [KIM, SAM, ROBIN, MIA];
export const INVITE = {
  memberId: "robin",
  secret: "invented",
  expiresAt: "2027-01-23T12:00:00.000Z",
};

export const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });
export const rows = (page: Page) => page.getByRole("main").getByRole("listitem");
export const row = (page: Page, name: string) => rows(page).filter({ hasText: name });
export const dialog = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
export const linkField = (page: Page) => page.getByRole("textbox", { name: "Invite link" });

export async function openPeople(page: Page, role: "owner" | "editor" = "owner") {
  await signInAs(page, "Alex", [{ name: HOME, role, others: EVERYONE }]);
  await page.goto(`${HOME_PATH}/people`);
  await heading(page, "People").waitFor();
  await rows(page).first().waitFor();
  return page;
}

export const refuse = (page: Page, path: string, code: string, status: number) =>
  page.route(`**/api/households/*/${path}`, (route) =>
    route.fulfill({ status, json: { code, requestId: "a1b2" } }),
  );
