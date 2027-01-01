import type { Page } from "playwright";

// Invented answers of the API, for a test that is not about signing in. Calling it again is like
// another person signing in, for example in another tab.
export async function signInAs(page: Page, name: string, { hasHome = true } = {}) {
  const id = `home-${name.toLowerCase()}`;
  const home = { id, name: `Home of ${name}` };
  const me = {
    id: name.toLowerCase(),
    name: `${name} Example`,
    households: hasHome ? [{ ...home, role: "owner", memberCount: 1 }] : [],
  };
  const household = {
    ...home,
    displayCurrency: "EUR",
    timeZone: "Europe/Berlin",
    members: [{ id: "me", displayName: name, type: "adult", role: "owner", isMe: true }],
    categories: [{ id: "rent", defaultKey: "rent", name: null }],
  };
  await page.route(`**/api/households/${id}`, (route) => route.fulfill({ json: household }));
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
}
