import { bindings, defineConfig, exports } from "cf/config";

export default defineConfig({
  worker: {
    name: "squirrel",
    entrypoint: "../api/src/index.ts",
    compatibilityDate: "2026-12-17",
    env: {
      // The production database, stored in the EU. bun run dev uses a local copy under the same ID.
      // Without its name: after a change in the dashboard, cf would take it for a conflict and refuse
      // to deploy.
      DB: bindings.d1({ id: "04268fdb-3c62-4b2a-9c9f-8318cfd0cd74" }),
      // The values are set in Cloudflare, and locally in .env. The address of the app is among them,
      // because this repository is public.
      APP_URL: bindings.secret(),
      BETTER_AUTH_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      SIGN_IN_LIMIT: bindings.rateLimit({
        namespace: "1002",
        simple: { limit: 10, period: 60 },
      }),
      USER_LIMIT: bindings.rateLimit({
        namespace: "1003",
        simple: { limit: 100, period: 60 },
      }),
      SIGNED_OUT_LIMIT: bindings.rateLimit({
        namespace: "1001",
        simple: { limit: 30, period: 60 },
      }),
    },
    exports: {
      // Hashes passwords outside the computing time of a normal request. It stores nothing, but the
      // free plan offers only this kind of storage.
      PasswordHasher: exports.durableObject({ storage: "sqlite" }),
    },
    observability: {
      // Cloudflare's own request logs hold full addresses and headers. Our log line replaces them.
      logs: { enabled: true, invocationLogs: false },
      redactQueryString: true,
      issues: { enabled: true },
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
  },
});
