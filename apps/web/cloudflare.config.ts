import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "squirrel",
    entrypoint: "../api/src/index.ts",
    compatibilityDate: "2026-12-17",
    env: {
      // The production database, stored in the EU. bun run dev uses a local copy under the same ID.
      DB: bindings.d1({ id: "04268fdb-3c62-4b2a-9c9f-8318cfd0cd74", name: "squirrel" }),
      SIGNED_OUT_LIMIT: bindings.rateLimit({
        namespace: "1001",
        simple: { limit: 30, period: 60 },
      }),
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
