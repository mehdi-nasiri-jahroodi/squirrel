import type { ExecutionContext } from "@cloudflare/workers-types";
import { createApp } from "./app";
import type { Bindings } from "./shared/api-env";

// Cloudflare finds the class by this export. cloudflare.config.ts names it.
export { PasswordHasher } from "./shared/password-hasher";

const app = createApp();

// Cloudflare offers our own exports here, and not among the other bindings.
type Context = ExecutionContext & { exports: { PasswordHasher: Bindings["PASSWORD_HASHER"] } };

export default {
  fetch(request: Request, env: Omit<Bindings, "PASSWORD_HASHER">, context: Context) {
    const bindings = { ...env, PASSWORD_HASHER: context.exports.PasswordHasher };
    return app.fetch(request, bindings, context);
  },
};
