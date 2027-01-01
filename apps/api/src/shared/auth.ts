import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@squirrel/schemas";
import { betterAuth, type BetterAuthOptions } from "better-auth/minimal";
import type { Db } from "../db/client";
import * as schema from "../db/schema";

const SETTING_NAMES = [
  "APP_URL",
  "BETTER_AUTH_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
] as const;
export type AuthSettings = Record<(typeof SETTING_NAMES)[number], string>;

const MIN_SECRET_LENGTH = 32;
const THIRTY_DAYS = 30 * 24 * 60 * 60;

// The name of the setting stands in the error's name, because the log shows only that.
class SettingError extends Error {
  constructor(setting: string) {
    super();
    this.name = `SettingError ${setting}`;
  }
}

// We never call Google for a person, so nothing it gives us for that is stored.
const NO_GOOGLE_TOKENS = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

export function buildAuthOptions(db: Db, settings: AuthSettings) {
  const missing = SETTING_NAMES.find((name) => !settings[name]);
  if (missing) throw new SettingError(missing);
  // Better Auth only warns about a short one, and its messages are switched off below.
  if (settings.BETTER_AUTH_SECRET.length < MIN_SECRET_LENGTH) {
    throw new SettingError("BETTER_AUTH_SECRET");
  }

  return {
    baseURL: settings.APP_URL,
    secret: settings.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
    },
    socialProviders: {
      google: {
        clientId: settings.GOOGLE_CLIENT_ID,
        clientSecret: settings.GOOGLE_CLIENT_SECRET,
        // A shared computer always asks which account.
        prompt: "select_account",
        disableIdTokenSignIn: true,
        mapProfileToUser: () => ({ image: undefined }),
      },
    },
    // An email address is not proven yet. Joining logins by it would let someone register with
    // another person's address and share their login later.
    account: { accountLinking: { enabled: false } },
    session: { expiresIn: THIRTY_DAYS },
    // Without `throw`, it prints a database error itself, with the values of the query.
    onAPIError: { errorURL: "/sign-in", throw: true },
    databaseHooks: {
      account: {
        create: { before: async (account) => ({ data: { ...account, ...NO_GOOGLE_TOKENS } }) },
        update: { before: async (account) => ({ data: { ...account, ...NO_GOOGLE_TOKENS } }) },
      },
      session: {
        create: {
          before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }),
        },
      },
    },
    advanced: {
      ipAddress: { disableIpTracking: true },
      useSecureCookies: settings.APP_URL.startsWith("https://"),
    },
    // Cloudflare counts the requests, see request-limit.ts.
    rateLimit: { enabled: false },
    // Its messages can hold email addresses.
    logger: { disabled: true },
    telemetry: { enabled: false },
  } satisfies BetterAuthOptions;
}

export const createAuth = (db: Db, settings: AuthSettings) =>
  betterAuth(buildAuthOptions(db, settings));
export type Auth = ReturnType<typeof createAuth>;
