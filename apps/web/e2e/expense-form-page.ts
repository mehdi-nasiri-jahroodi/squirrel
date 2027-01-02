import type { Page, Route } from "playwright";
import { openers } from "./expenses-page.ts";
import { button } from "./sign-in-page.ts";
import { buildExpense, type HomeOfPerson, homeId, signInAs } from "./signed-in-as.ts";

// The form for a new expense, in a home with invented answers.
export const PHONE = { width: 360, height: 740 };
export const OAK = "Oak Street";
export const PATH = `/homes/${homeId(OAK)}/expenses`;
export const PEOPLE_PATH = `/homes/${homeId(OAK)}/people`;
export const SAM = { id: "sam", displayName: "Sam", type: "adult" } as const;
const MIKA = { id: "mika", displayName: "Mika", type: "child" } as const;

export const form = (page: Page) => page.getByRole("dialog", { name: "Add expense" });
// The first row of the table has the same fields.
export const inDialog = (page: Page, name: string) =>
  page.getByRole("dialog").getByRole("textbox", { name, exact: true });
export const amount = (page: Page) => inDialog(page, "Amount");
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
  await page.getByRole("main").locator("li, th[scope=row]").first().waitFor();
  return page;
}

// An expense in the list, and its form.
export const LUNCH = buildExpense(OAK, {
  amountMinor: 3420,
  categoryId: "dining_out",
  description: "Lunch",
  version: 3,
});
export const editForm = (page: Page) => page.getByRole("dialog", { name: "Edit expense" });
export const inEditForm = (page: Page, name: string) =>
  editForm(page).getByRole("button", { name, exact: true });

export async function openLunch(page: Page, settings: Partial<HomeOfPerson> = {}) {
  await openOak(page, { expenses: [LUNCH], ...settings });
  await openers(page).first().click();
  await editForm(page).waitFor();
  return page;
}

type ExistingAnswer = (route: Route) => Promise<void>;
export const lose: ExistingAnswer = (route) => route.abort();
export const refuse =
  (code: string, status: number, details?: object): ExistingAnswer =>
  (route) =>
    route.fulfill({ status, json: { code, requestId: "a1b2", details } });

// Answers each change, deletion and restoring in turn, and as done when nothing else is given.
export async function answerExisting(page: Page, answers: ExistingAnswer[] = []) {
  const sent: { action: string; content: Record<string, unknown> }[] = [];
  await page.route(`**/api/households/${homeId(OAK)}/expenses/**`, async (route) => {
    const address = new URL(route.request().url());
    const method = route.request().method();
    const content =
      method === "DELETE"
        ? { version: Number(address.searchParams.get("version")) }
        : route.request().postDataJSON();
    sent.push({ action: address.pathname.endsWith("/restore") ? "restore" : method, content });
    const answer = answers.shift();
    if (answer) return answer(route);
    const version = content.version + 1;
    await route.fulfill({
      json: method === "DELETE" ? { version } : { ...LUNCH, ...content, version },
    });
  });
  return sent;
}

export async function openForm(page: Page) {
  await button(page, "Add expense").first().click();
  await amount(page).waitFor();
}
