import { type CategoryKey, type Expense, STARTING_CATEGORY_KEYS } from "@squirrel/schemas";
import type { Page } from "playwright";

type OtherMember = {
  id: string;
  displayName: string;
  type: "adult" | "child" | "pet";
  role?: "owner" | "editor";
  invitedUntil?: string;
};
export type HomeOfPerson = {
  name: string;
  role?: "owner" | "editor";
  others?: OtherMember[];
  timeZone?: string;
  monthStartDay?: number;
  // One for the rent if left out. Every month gets the same.
  expenses?: Expense[];
  // How often each category was used lately. Never if left out.
  recentUses?: Partial<Record<CategoryKey, number>>;
};

// An ID the address can hold, such as home-of-alex.
export const homeId = (name: string) => name.toLowerCase().replaceAll(" ", "-");

// An invented expense, paid by the signed-in person.
export const buildExpense = (home: string, values: Partial<Expense> = {}): Expense => ({
  id: crypto.randomUUID(),
  date: "2027-01-15",
  amountMinor: 90000,
  currency: "EUR",
  categoryId: "rent",
  description: null,
  paidBy: `me-${homeId(home)}`,
  forWhom: null,
  version: 1,
  ...values,
});

// Invented answers of the API, for a test that is not about signing in. Calling it again is like
// another person signing in, for example in another tab.
export async function signInAs(
  page: Page,
  name: string,
  homes: HomeOfPerson[] = [{ name: `Home of ${name}` }],
) {
  const households = homes.map((home) => ({
    id: homeId(home.name),
    name: home.name,
    role: home.role ?? "owner",
    memberCount: 1 + (home.others?.length ?? 0),
    others: home.others ?? [],
    timeZone: home.timeZone ?? "Europe/Berlin",
    monthStartDay: home.monthStartDay ?? 1,
    recentUses: home.recentUses ?? {},
    expenses: home.expenses ?? [buildExpense(home.name)],
  }));
  for (const { id, name: homeName, role, others, expenses, ...settings } of households) {
    const household = {
      id,
      name: homeName,
      displayCurrency: "EUR",
      timeZone: settings.timeZone,
      monthStartDay: settings.monthStartDay,
      members: [
        {
          id: `me-${id}`,
          displayName: `${name} in ${homeName}`,
          type: "adult",
          role,
          isMe: true,
          invitedUntil: null,
        },
        ...others.map((other) => ({ role: null, invitedUntil: null, ...other, isMe: false })),
      ],
      categories: STARTING_CATEGORY_KEYS.map((key) => ({
        id: key,
        defaultKey: key,
        name: null,
        recentUses: settings.recentUses[key] ?? 0,
      })),
    };
    await page.route(`**/api/households/${id}`, (route) => route.fulfill({ json: household }));
    await page.route(`**/api/households/${id}/expenses*`, (route) =>
      route.fulfill({ json: { expenses } }),
    );
  }
  const me = { id: name.toLowerCase(), name: `${name} Example`, households };
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
}
