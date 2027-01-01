import type { D1Database } from "@cloudflare/workers-types";
import { apiErrorSchema } from "@squirrel/schemas";
import { createApp } from "../app";
import type { Bindings } from "../shared/api-env";
import { buildBindings, TEST_SETTINGS } from "./api-server";
import { answerAsGoogle, GOOGLE_CODE } from "./fake-google";

export const PASSWORD = "private-password";
export const NAME = "Private Name";

type PostOptions = { body?: object; cookie?: string; origin?: string };
type GoogleOptions = { answer?: string; cookie?: string; changes?: Partial<Bindings> };

export const readCookies = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";").at(0))
    .join("; ");

// Accepts the answer of the app and of the built Worker.
export async function readFailure(response: { status: number; json: () => Promise<unknown> }) {
  const { code, field } = apiErrorSchema.parse(await response.json());
  return { status: response.status, code, field };
}

// Everything a browser does to sign in, sent to the app with a real local database.
export function createSignInClient(database: D1Database) {
  const bindings = buildBindings({ DB: database });

  function post(path: string, { body = {}, cookie = "", origin }: PostOptions = {}) {
    const headers = {
      "Content-Type": "application/json",
      Origin: origin ?? TEST_SETTINGS.APP_URL,
      Cookie: cookie,
    };
    return createApp().request(
      path,
      { method: "POST", headers, body: JSON.stringify(body) },
      bindings,
    );
  }

  const get = (path: string, cookie = "") =>
    createApp().request(path, { headers: { Cookie: cookie } }, bindings);

  // A trial route that shows what the other routes know about the person, with the IDs.
  function askWhoIsSignedIn(cookie: string, changes: Partial<Bindings> = {}) {
    const app = createApp();
    app.get("/api/trial", (context) => context.json(context.get("person") ?? null));
    return app.request(
      "/api/trial",
      { headers: { Cookie: cookie, "CF-Connecting-IP": "203.0.113.7" } },
      { ...bindings, ...changes },
    );
  }

  async function signInWithGoogle(
    email: string,
    { answer = `code=${GOOGLE_CODE}`, cookie, changes }: GoogleOptions = {},
  ) {
    const google = answerAsGoogle({ id: `google-${email}`, email, name: NAME });
    try {
      const start = await post("/api/auth/google");
      // Safe assertion: this is what the route answers.
      const { url } = (await start.json()) as { url: string };
      const state = new URL(url).searchParams.get("state");
      return await createApp().request(
        `/api/auth/callback/google?${answer}&state=${state}`,
        {
          headers: {
            Cookie: cookie ?? readCookies(start),
            "User-Agent": "private-browser",
            "CF-Connecting-IP": "203.0.113.7",
            "X-Forwarded-For": "203.0.113.7",
          },
        },
        { ...bindings, ...changes },
      );
    } finally {
      google.mockRestore();
    }
  }

  return {
    get,
    post,
    askWhoIsSignedIn,
    signInWithGoogle,
    register: (email: string, name = NAME) =>
      post("/api/auth/register", { body: { name, email, password: PASSWORD } }),
    signIn: (email: string, password = PASSWORD) =>
      post("/api/auth/sign-in", { body: { email, password } }),
    readPerson: async (cookie: string): Promise<unknown> => (await askWhoIsSignedIn(cookie)).json(),
    countUsers: (email: string) =>
      database
        .prepare("SELECT count(*) AS users FROM user WHERE email = ?")
        .bind(email)
        .first<number>("users"),
  };
}

// A database that fails for every query with this text. The failure repeats the query, as D1 does.
export function failOnQuery(database: D1Database, text: string): D1Database {
  return new Proxy(database, {
    get(target, name) {
      if (name === "prepare") {
        return (query: string) => {
          if (query.includes(text)) throw new Error(`D1 failed: ${query}`);
          return target.prepare(query);
        };
      }
      const value: unknown = Reflect.get(target, name);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
