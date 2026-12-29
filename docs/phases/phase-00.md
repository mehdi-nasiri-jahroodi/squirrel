# Phase 0: Skeleton and backups

**Status:** in progress.

## Progress

Last updated: 2026-12-30. Numbers refer to "What this phase delivers".

- **Done:** repository safety (1), monorepo (2), API (3), web page (4), local database (5), production database (6), error shape (9), request logs (10), coding standards as checks (12).
- **Partly done:**
  - Checks and deploy (7): the checks run on GitHub for every pull request, and `main` accepts no direct pushes. The deploy job is written, but has not run yet.
  - Request limit (11): works locally. Whether the free Cloudflare plan includes it shows at the first deploy.
  - Monitoring (14): Issues is on in `cloudflare.config.ts`, but starts with the first deploy.
  - Asking before commits (13): `opencode.jsonc` is written but not tried.
- **Not started:** backups (8).
- **Next step:** merge the deploy job, then the checks on the public address and the first backup.

**Goal:** an empty web page on a public address that shows a live answer from the API and the database, and updates by itself when code reaches the main branch.

**Read first:** `AGENTS.md`, `docs/coding-standards.md`, and in `docs/plan.md` the sections "Monorepo layout" and "Local development and database changes", including "Errors, logs, limits and monitoring".

## What this phase delivers

1. **Repository safety.** Ignore rules, an example environment file and secret scanning are in place before the first push, because the repository is public.
2. **Monorepo.** Web app, API and one small shared package, working together through Bun workspaces.
3. **API.** One health address that also checks the database.
4. **Web page.** A plain page that shows whether the API answers: loading, OK or error.
5. **Local database.** It runs on the laptop, with a first placeholder table, invented sample data and one command to reset it.
6. **Production database.** Created in the EU, updated by migrations on every deploy.
7. **Automatic checks and deploy.** Every change is checked for secrets, types, lint, format and tests. Only the main branch deploys, and only when all checks pass.
8. **Backups.** One command to export production, and one to prove that an export can be restored.
9. **Errors.** One shared shape for every failed request, with a code and a request ID.
10. **Logs.** One line per request without personal data; Cloudflare's automatic request logs are off.
11. **Request limit.** Too many requests from one address are refused with a clear code.
12. **Coding standards as checks.** The limits and rules from `docs/coding-standards.md` run in `bun run verify` and in GitHub's checks.
13. **Asking before commits.** The coding tool itself is set to ask before a commit, push or deploy, so this does not depend on the written rule alone.
14. **Monitoring.** Cloudflare's Issues is on, so an unexpected error shows up there by itself.

## Not in this phase

Sentry or another monitoring tool, sign-in, design, translations, real tables, money logic and the mobile app.

## The owner's part

- [x] Install Bun 1.5 and Node LTS.
- [x] Create a public GitHub repository named `squirrel`, with secret scanning and push protection on.
- [x] Create a free Cloudflare account and sign in to its command-line tool.
- [x] Create the production database when the agent asks for it.
- [x] Create a Cloudflare access token with only the permissions needed to deploy, and store it in GitHub's secret settings. Never paste it into a chat or a file.

## Decisions already made

- One address serves both the web app and the API.
- The Worker configuration and local secrets live beside the web app, because Cloudflare's Vite plugin starts everything from there.
- Vite stays, and all tests run with Bun.
- Node is needed only because the Cloudflare tool depends on it.
- The database export uses Wrangler, because the newer Cloudflare tool cannot export yet.

**Asking before commits.** For OpenCode, a project file `opencode.jsonc` holds these rules. The form follows its [permissions page](https://opencode.ai/docs/permissions/), seen in December 2026; check it against the installed version. The last matching rule wins, so they stand at the end.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "shell", "resource": "git commit *", "effect": "ask" },
    { "action": "shell", "resource": "git push *", "effect": "ask" },
    { "action": "shell", "resource": "git merge *", "effect": "ask" },
    { "action": "shell", "resource": "git reset *", "effect": "ask" },
    { "action": "shell", "resource": "cf deploy *", "effect": "ask" }
  ]
}
```

Add any other command that deploys or changes the production database. When OpenCode asks, the owner allows it once, never "always", because that is saved for the whole project. Another coding tool needs its own version of this setting.

A small trial on 28 December 2026 confirmed that these parts work together locally. The real database, deployment, GitHub checks and production export were not tried, because they need the owner's accounts.

## Done when

- [x] On a fresh copy of the repository, install, reset and start are the only steps needed to see the page say OK.
- [ ] A visible change on the main branch appears on the public address without manual work.
- [ ] The public page shows an answer that came from the production database.
- [ ] A failing test stops the deploy.
- [ ] One production backup has passed the restore check.
- [x] An unknown API address and a deliberate failure both answer in the shared error shape, and the failure's request ID finds its log line.
- [ ] On the public address, a test failure appears in Cloudflare's Issues. The test route is removed afterwards.
- [x] Too many requests in a minute are refused with `too_many_requests`.
- [x] A test proves that a log line contains no request contents, address or token.
- [x] A trial file of 350 lines gives a warning, one of 650 lines fails, also with a comment that switches the rule off, and a route that imports a query fails. The trial files are removed afterwards.
- [x] The health address already follows route, service, queries, as the example for later features.
- [ ] The coding tool asks before a trial commit, and refusing it leaves everything uncommitted.
- [ ] No secret, database file or backup is in the repository.
