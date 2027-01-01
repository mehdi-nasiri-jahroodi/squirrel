# Notes for the next session

**Last step (2027-01-01):** Phase 4, step 5: the page for an invited person. Next: step 6 with the owner, a real invite between two phones and the computing times. Still open from Phase 3: measure a Google sign-in. Still open from Phase 2: the owner looks at the kitchen sink on a real phone.

Things an agent needs to know that fit in no other document. The rule is in `AGENTS.md`, section "Keep the docs up to date". Correct or delete a note that is no longer true.

- **Lint config (2026-12-29):** `bun lint --config <file>` ignored every file when tried with our TOML config in Bun 1.5.0. `bun --config=<file> lint` works, so `scripts/check-file-size.ts` uses that form.
- **Database ID (2026-12-29):** local and production databases share one ID. A `cf d1` command without `--local` changes production, so use `bun run db:reset` for local work.
- **API tests (2026-12-29):** they run the built Worker, so run them with `bun run verify` or build `apps/web` first. A plain `bun test` can test an old build.
- **drizzle-kit (2026-12-29):** it exits with 0 even after an error and cannot write to an absolute path. `check-migrations.ts` therefore reads its output.
- **Public address (2026-12-30):** the repository is public, so never write the address of the app in it. The deploy job hides it in its log.
- **ws override (2026-12-31):** `overrides` in `package.json` lifts `ws` to 8.23.4 because of security warnings. Cloudflare's tools pin 8.23.1. Remove it once they use 8.23.4 or newer.
- **Bun Glob (2026-12-31):** a brace group with a slash, such as `{apps/web,packages/ui}/src`, finds nothing and gives no error. Search each folder separately.
- **Kitchen sink test (2026-12-31):** it starts Vite without Cloudflare through `vite-plugins.ts`, so a new page plugin belongs there and not in `vite.config.ts`.
- **Radix in browser tests (2026-12-31):** hold an arrow key with `{ delay: 50 }`, or a radio button is focused but not chosen. Or wait until it is chosen before the next key. In an open select, wait for `[data-highlighted]` to move after each key.
- **Dev server and new packages (2026-12-31):** restart `bun run dev` after installing packages. A server started before Tailwind was installed answered `app.css` with 500 after every CSS change; a fresh one did not.
- **cf d1 raw (2026-12-31):** its `--batch` accepts only text as parameters and answers "Invalid input" for a number. `reset-local-database.ts` therefore sends numbers as text.
- **Changing a column (2026-12-31):** SQLite cannot change most column rules, so drizzle-kit rebuilds the table with `PRAGMA foreign_keys=OFF`. D1 ignores that, and dropping the old table deletes or unlinks the rows that refer to it. `db:check` refuses such a migration. Add a new column instead, or ask the owner.
- **Archived rows (2026-12-31):** `findOwnMember` and `findOwnCategory` also return archived rows, which old expenses need. Phase 5 decides whether a new expense may use them.
- **Development routes (2027-01-01):** keep everything inside a function that `app.ts` calls behind `import.meta.env.DEV`. Code at the top level of such a file stayed in the live build.
- **A second dev server (2027-01-01):** `bun run dev` refuses to start twice for the same folder. Ask before stopping the owner's. It reads `.env` only when it starts.
- **cf deploy after a dashboard change (2027-01-01):** in CI, cf 1.4.0 stops when our settings seem to conflict with those in Cloudflare, and always after a change through the API. Keep the name of the database out of `cloudflare.config.ts`, and set secrets in the dashboard.
- **Browser tests of the real app (2027-01-01):** `openApp` opens `http://localhost` without a port and lets Chromium map it to the test server, because the API accepts changes only from `APP_URL`. All tests of one file share two limits a minute: 10 requests to `/api/auth`, and 30 others without a sign-in, such as `/api/me` on every page load. Invent answers where the real one does not matter, or start another file, which gets its own server.
- **When the person or the home changes (2027-01-01):** another tab can sign in someone else while a form is open. `router.tsx` gives each `Outlet` the ID of the person or the home as a key, so the page starts again.
- **Leaving a page from a sheet (2027-01-01):** only navigate, and do not close the sheet as well. An open sheet has its own entry in the history, so both together would take two steps at once. The new page removes the sheet.
- **Reading the address while leaving a page (2027-01-01):** `useLocation` already gives the new address while the old page is still shown. A page that reads the part after `#` must also check the path, as `invite-page.tsx` does.
- **Backups (2027-01-01):** one `wrangler d1 export` writes rows before the tables they refer to, so it cannot be restored once there are people. `db:backup` therefore exports tables and rows separately. Backups from before this change may need their tables moved to the top. An export blocks the live database for a moment.
- **Computing time of one request (2027-01-01):** `wrangler tail squirrel --format json` shows `cpuTime` and `outcome`; the login of `cf` has no access to logs. It needs several seconds to connect. Its output holds IP addresses, so keep only the times. Wrangler needs the owner's yes for this.
- **Our own Durable Object (2027-01-01):** it is reached through `ctx.exports` in `index.ts`, as Cloudflare advises, and not through a binding. Tests that call the app directly get a stand-in from `buildBindings`. Its `jurisdiction("eu")` works only on Cloudflare; the local server answers with an error. So `auth.ts` uses it only with an https `APP_URL`, and only the live app can prove it, as it did on 2027-01-01.
