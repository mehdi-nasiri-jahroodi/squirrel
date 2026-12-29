import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "squirrel",
    entrypoint: "../api/src/index.ts",
    compatibilityDate: "2026-12-17",
    env: {
      // Placeholder until the production database exists. Without an ID, a deploy would create
      // one by itself, outside our choice of region.
      DB: bindings.d1({ id: "00000000-0000-4000-8000-000000000000", name: "squirrel" }),
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
  },
});
