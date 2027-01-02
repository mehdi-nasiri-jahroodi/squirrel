import type { Page, Route } from "playwright";
import { button, field } from "./sign-in-page.ts";
import { type HomeOfPerson, homeId, signInAs } from "./signed-in-as.ts";

// The form for a new expense, in a home with invented answers.
export const PHONE = { width: 360, height: 740 };
export const OAK = "Oak Street";
export const PATH = `/homes/${homeId(OAK)}/expenses`;
export const PEOPLE_PATH = `/homes/${homeId(OAK)}/people`;
const SAM = { id: "sam", displayName: "Sam", type: "adult" } as const;
const MIKA = { id: "mika", displayName: "Mika", type: "child" } as const;

export const form = (page: Page) => page.getByRole("dialog", { name: "Add expense" });
export const amount = (page: Page) => field(page, "Amount");
export const inForm = (page: Page, name: string) =>
  form(page).getByRole("button", { name, exact: true });
// A message stands on the page twice for a moment, once for screen readers.
export const message = (page: Page, text: string) =>
  page.getByRole("listitem").filter({ hasText: text });
export const conflict = (sent: object, values: object) => ({
  status: 409,
  json: { code: "edit_conflict", requestId: "a1b2", details: { ...sent, version: 1, ...values } },
});

// Answers each new expense in turn, and as saved when nothing else is given.
export async function answerSaving(page: Page, answers: ((route: Route) => Promise<void>)[] = []) {
  const sent: Record<string, unknown>[] = [];
  await page.route(`**/api/households/${homeId(OAK)}/expenses`, async (route) => {
    const expense = route.request().postDataJSON();
    sent.push(expense);
    const answer = answers.shift();
    if (answer) await answer(route);
    else await route.fulfill({ status: 201, json: { ...expense, version: 1 } });
  });
  return sent;
}

export async function openOak(page: Page, settings: Partial<HomeOfPerson> = {}, path = PATH) {
  await page.clock.setFixedTime(new Date("2027-01-16T12:00Z"));
  await signInAs(page, "Alex", [{ name: OAK, others: [SAM, MIKA], ...settings }]);
  await page.goto(path);
  await page.getByRole("main").getByRole("listitem").first().waitFor();
  return page;
}

export async function openForm(page: Page) {
  await button(page, "Add expense").first().click();
  await amount(page).waitFor();
}
