# Notes for the next session

**Last step (2026-12-29):** Project skeleton pushed to GitHub, checks pass. Next: local database (Phase 0).

Things an agent needs to know that fit in no other document. The rule is in `AGENTS.md`, section "Keep the docs up to date". Correct or delete a note that is no longer true.

- **Lint config (2026-12-29):** `bun lint --config <file>` ignored every file when tried with our TOML config in Bun 1.5.0. `bun --config=<file> lint` works, so `scripts/check-file-size.ts` uses that form.
- **Health hook (2026-12-29):** `useHealth` is in `apps/web` only because Phase 0 allows one shared package. Move it to `packages/api-client` when that package is created.
