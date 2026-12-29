# Squirrel

A shared household expense tracker that replaces a Google Sheet. Work in progress: so far the repository holds the project skeleton, the plan and the designs.

## Start

Needs [Bun](https://bun.com) 1.5.0 and Node 22.19 or later.

```sh
bun install
bun run dev
```

The page shows whether the API answers. `bun run verify` runs lint, format, file size, type checks, tests and the build.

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
