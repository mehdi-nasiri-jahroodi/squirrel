import type { Page } from "playwright";

type OtherMember = {
  id: string;
  displayName: string;
  type: "adult" | "child" | "pet";
  role?: "owner" | "editor";
  invitedUntil?: string;
};
type HomeOfPerson = { name: string; role?: "owner" | "editor"; others?: OtherMember[] };

// An ID the address can hold, such as home-of-alex.
export const homeId = (name: string) => name.toLowerCase().replaceAll(" ", "-");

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
  }));
  for (const { id, name: homeName, role, others } of households) {
    const household = {
      id,
      name: homeName,
      displayCurrency: "EUR",
      timeZone: "Europe/Berlin",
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
      categories: [{ id: "rent", defaultKey: "rent", name: null }],
    };
    await page.route(`**/api/households/${id}`, (route) => route.fulfill({ json: household }));
  }
  const me = { id: name.toLowerCase(), name: `${name} Example`, households };
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
}
