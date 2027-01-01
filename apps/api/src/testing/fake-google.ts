import { spyOn } from "bun:test";
import { TEST_SETTINGS } from "./api-server";

export const GOOGLE_CODE = "private-google-code";

const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString("base64url");

// Answers in place of Google, so no test needs the internet.
export function answerAsGoogle(person: { id: string; email: string; name: string }) {
  const now = Math.floor(Date.now() / 1000);
  const identity = {
    iss: "https://accounts.google.com",
    aud: TEST_SETTINGS.GOOGLE_CLIENT_ID,
    sub: person.id,
    email: person.email,
    email_verified: true,
    name: person.name,
    picture: "https://example.com/private-picture",
    iat: now,
    exp: now + 3600,
  };
  const answer = {
    access_token: "private-access-token",
    refresh_token: "private-refresh-token",
    token_type: "Bearer",
    expires_in: 3600,
    id_token: `${encode({ alg: "RS256", kid: "invented" })}.${encode(identity)}.signature`,
  };

  const realFetch = globalThis.fetch;
  const fakeFetch = async (...[input, init]: Parameters<typeof fetch>) => {
    const address = input instanceof Request ? input.url : String(input);
    return address.includes("googleapis.com") ? Response.json(answer) : realFetch(input, init);
  };
  return spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(fakeFetch, { preconnect: realFetch.preconnect }),
  );
}
