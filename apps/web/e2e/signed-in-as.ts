// An invented answer of /api/me, for a test that is not about signing in.
export const signedInAs = (name: string, { hasHome = true } = {}) =>
  JSON.stringify({
    id: name.toLowerCase(),
    name: `${name} Example`,
    household: hasHome
      ? {
          id: "home",
          name: `Home of ${name}`,
          displayCurrency: "EUR",
          timeZone: "Europe/Berlin",
          members: [{ id: "me", displayName: name, type: "adult", role: "owner" }],
          categories: [{ id: "rent", defaultKey: "rent", name: null }],
        }
      : null,
  });
