# Squirrel

A shared household expense tracker that replaces a Google Sheet. Work in progress: so far the repository holds the project skeleton, the plan and the designs.

## Start

Needs [Bun](https://bun.com) 1.5.0 and Node 22.19 or later.

```sh
bun install
bun run db:reset
bun run dev
```

`db:reset` deletes the local database, runs all migrations and adds invented sample data. The page shows whether the API and the database answer. `bun run verify` runs lint, format, file size, migrations, type checks, tests and the build. `bun run verify:e2e` opens the app in a real browser; run `bun run --cwd apps/web playwright install chromium` once before it.

## Where things are

| Path               | Content                                |
| ------------------ | -------------------------------------- |
| `apps/web`         | React app and the Worker configuration |
| `apps/api`         | Hono API                               |
| `packages/schemas` | Zod schemas and types shared by both   |
| `docs/plan.md`     | The full plan                          |
| `docs/phases`      | One file for each phase                |
| `docs/design`      | Screen designs, with invented data     |
| `AGENTS.md`        | Rules for coding agents                |
