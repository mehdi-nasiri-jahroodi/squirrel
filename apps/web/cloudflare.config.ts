import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "squirrel",
    entrypoint: "../api/src/index.ts",
    compatibilityDate: "2026-12-17",
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
  },
});
