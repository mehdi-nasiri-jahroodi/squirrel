import type { D1Database } from "@cloudflare/workers-types";
import { createTestServer } from "@cloudflare/test-server";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import type { Bindings } from "../shared/api-env";
import type { AuthSettings } from "../shared/auth";

// Invented values. The built Worker refuses to answer without them.
export const TEST_SETTINGS: AuthSettings = {
  APP_URL: "http://localhost",
  BETTER_AUTH_SECRET: "invented-secret-that-is-used-only-in-tests",
  GOOGLE_CLIENT_ID: "invented-client-id",
  GOOGLE_CLIENT_SECRET: "invented-client-secret",
};

const MIGRATIONS_DIRECTORY = `${import.meta.dir}/../../migrations`;

// Runs the built Worker, so build apps/web first.
export function createApiServer() {
  return createTestServer({
    workers: [
      {
        projectDir: `${import.meta.dir}/../../../web`,
        envOverrides: Object.fromEntries(
          Object.entries(TEST_SETTINGS).map(([name, value]) => [name, { type: "text", value }]),
        ),
      },
    ],
  });
}

export async function migrateDatabase(server: ReturnType<typeof createApiServer>) {
  const worker = server.getWorker();
  await worker.applyD1Migrations("DB", { dir: MIGRATIONS_DIRECTORY });
  return (await worker.getEnv<{ DB: D1Database }>()).DB;
}

// Stands in for the Durable Object, which exists only in the built Worker.
export function createPasswordHasher(
  hashing: ReturnType<Bindings["PASSWORD_HASHER"]["getByName"]>,
): Bindings["PASSWORD_HASHER"] {
  const hasher = { getByName: () => hashing };
  return { ...hasher, jurisdiction: () => hasher };
}

const noLimit = { limit: async () => ({ success: true }) };

// For tests that call the app directly instead of the built Worker.
export function buildBindings(changes: Partial<Bindings> = {}): Bindings {
  return {
    ...TEST_SETTINGS,
    // Safe assertion: a test that needs the database passes its own.
    DB: {} as D1Database,
    // The same calculation as in the Durable Object.
    PASSWORD_HASHER: createPasswordHasher({ hash: hashPassword, verify: verifyPassword }),
    SIGN_IN_LIMIT: noLimit,
    USER_LIMIT: noLimit,
    SIGNED_OUT_LIMIT: noLimit,
    ...changes,
  };
}
