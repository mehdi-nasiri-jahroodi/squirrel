# Notes for the next session

**Last step (2026-12-29):** Request logs and request limit, tested locally. Next: production database and automatic deploy (Phase 0).

Things an agent needs to know that fit in no other document. The rule is in `AGENTS.md`, section "Keep the docs up to date". Correct or delete a note that is no longer true.

- **Lint config (2026-12-29):** `bun lint --config <file>` ignored every file when tried with our TOML config in Bun 1.5.0. `bun --config=<file> lint` works, so `scripts/check-file-size.ts` uses that form.
- **Database ID (2026-12-29):** `cloudflare.config.ts` holds a placeholder. Replace it when the production database exists, before the first deploy. Then run `bun run db:reset` once, because the local database is stored under this ID.
- **API tests (2026-12-29):** they run the built Worker, so run them with `bun run verify` or build `apps/web` first. A plain `bun test` can test an old build.
- **Health hook (2026-12-29):** `useHealth` is in `apps/web` only because Phase 0 allows one shared package. Move it to `packages/api-client` when that package is created.
