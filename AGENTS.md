# Squirrel: rules for coding agents

Squirrel is a shared household expense tracker that replaces a Google Sheet. These rules apply to every task. `docs/plan.md` holds the full plan; `docs/phases/` holds one detailed file per phase.

## Where to find things

This file holds only the rules. The main decisions and their reasons are in `docs/plan.md`. It is long, so do not load all of it by default. Open the matching section when:

- the phase file names it,
- the task touches a topic in the table below and the answer is not in the phase file or the code, or
- you are about to choose or assume something about the product, data, design or tools.

Never guess a decision that the plan may already contain. If the plan does not answer it, ask the owner.

When asked only to "implement phase N", open `docs/phases/phase-NN.md` and follow the same approach.

| You need | Section in `docs/plan.md` |
| --- | --- |
| Screens, starting and suggested categories | MVP scope |
| Overview of all phases | Build phases |
| Tools and why they were chosen | Stack; Appendix: tool notes |
| Folders and sharing rules | Monorepo layout |
| Tables, fields and relations, with diagram; dates and time zones; automatic posting; offline entry; edit conflicts; export and account deletion | Data model |
| Colors, type, shapes, navigation, alert rules, savings target, screens without data | Brand and budget alerts |
| Database connection, secrets, backups, errors, logs, request limits, monitoring | Local development and database changes |
| Languages | Translations |

**Before writing code, read `docs/coding-standards.md`.** It covers file size, folders, names, the path of a request, comments and the phase report.

**Before naming anything about money or time, read `GLOSSARY.md`.** Use its words in code, docs and on screens.

The list of shared interface components is in `docs/phases/phase-02.md`, section "Component list".

For any screen, also open `docs/design/README.md`. It lists the pictures and the matching HTML reference for each phase. For a screen under "Later drawings", or one that is not drawn, show the owner the first version before finishing it.

## How to work

1. Read the phase file for the task and `docs/agent-notes.md`, then the parts of `docs/plan.md` you need, as described above.
2. Show a short plan and wait for approval before changing files. In it, name the existing components, hooks and functions you will reuse, and every new shared one with the reason.
3. Never build from a phase file marked "outline only". Write its details first, in the format of `phase-01.md`, and wait for approval.
4. Build only the current phase. Do not add code, tables or packages for later phases. The base components listed for Phase 2 are the one exception: they are built before the screens that use them.
5. If the phase file and the code disagree, or a documented command fails, stop and say so. Do not work around it silently.
6. Before finishing, run `bun run verify` and go through every "Done when" item. Report what passed, what did not, and what you could not test, in the form described in `docs/coding-standards.md`.
7. **Never commit or push directly to `main`.** Work on a branch and open a pull request. Merge only when all checks pass and the owner said yes to this merge. Once automatic deploy exists, merging puts the app online.
8. **Never commit, push, merge or deploy without the owner's clear yes.** The owner reviews every change first. The steps are in `docs/coding-standards.md`, "Commits need the owner's yes".

The owner is an experienced frontend developer who is newer to backend and databases. Explain backend and database choices in one or two plain sentences.

## Keep the docs up to date

The docs are the project's memory. The next session knows only what is in this repository, not what was said in the chat.

**Update them only when:**

- the owner made a big decision about the product, data, design or tools,
- a step or a phase is implemented, or
- you found a problem or workaround that would cost the next agent time.

Do not update them after a question, a small fix or an idea that is not decided yet.

| What changed | Where it goes |
| --- | --- |
| A decision | The matching section of `docs/plan.md` |
| A rule for writing code | `docs/coding-standards.md` |
| A word for something in the product: new, renamed or with another meaning | `GLOSSARY.md`, in the same change as the code |
| Progress in a phase | The phase file |
| Anything useful that fits nowhere else | `docs/agent-notes.md` |

- **Progress:** when a step is finished, update "Status" at the top of the phase file: not started, in progress or complete. While it is in progress, keep a short "Progress" section below it with what is done and what remains. Tick a "Done when" item only after testing it. A phase is complete only when every item is ticked.
- **Last step:** after each implementation, replace the "Last step" line at the top of `docs/agent-notes.md`. Always one line, never a second one.
- **Notes:** one to three lines with what, why and the date. Do not log what you did; Git shows that. Correct or delete what is no longer true.
- Never change a decision or a rule without the owner's yes. List every doc change in your report.
- The repository is public: no secrets or personal data.

## Anything that costs money

Never create or change a cost, such as a plan, subscription, payment method, domain or paid feature, unless the owner replied with exactly `APPROVE COST: <what> <amount>`. "Yes" or an approved plan is not enough. If you are unsure whether something costs money, treat it as if it does.
**Before asking for this approval, read `docs/cost-approval.md`.**

## Stack

TypeScript everywhere. Bun 1.5 (pinned), Turborepo, Hono on Cloudflare Workers, Cloudflare D1, Drizzle, Zod, Better Auth, React, Vite, TanStack Query, TanStack Form, TanStack Router, Tailwind, Radix, React DayPicker (installed as `@daypicker/react`), i18next. Do not replace any of these or add an overlapping library without asking.

- Use Bun for install, scripts, tests, type check, lint and format. Do not add ESLint, Prettier, Jest or Vitest.
- Keep Node LTS installed: the Cloudflare CLI needs it.
- Use the `cf` CLI. Use Wrangler only for D1 export, which `cf` does not have yet.
- Many of these versions are recent. Check the official documentation before relying on memory.

## Structure

```text
apps/web/              React app; also holds cloudflare.config.ts and vite.config.ts
apps/api/              Hono API, database schema, migrations
packages/schemas/      Zod schemas and inferred types
packages/core/         Money, budget, recurring and report logic
packages/api-client/   Typed Hono client and query hooks
packages/i18n/         Translations and display formatting
packages/tokens/       Colors, type scale, corners
packages/ui/           Design system: the web app's base components (from Phase 2)
```

- Create a package only in the phase that first needs it.
- `core` and `schemas` never import React, Hono, Drizzle or Cloudflare code, and do no I/O.
- `ui` knows nothing about expenses, budgets or the API. It may use `tokens` and `i18n`, never `core`, `schemas` or `api-client`.
- The database schema stays in `apps/api`. Other code uses the Zod types.
- One Worker serves the API under `/api/*` and the web app for everything else.

## Reuse before creating

You start each phase without remembering the earlier ones, so look before you write.

1. **Search first.** Before writing a component, hook, helper, schema or query, search `packages/` and the app for one that does the same job.
2. **Extend, do not copy.** If one almost fits, add an option or a slot to it and check the places that already use it. Never create a second version, such as `ExpenseModal` beside `Dialog`.
3. **The kind of thing decides where it lives, not how often it is used.**

| Kind | Place | Example |
| --- | --- | --- |
| Base component, without knowledge of the app | `packages/ui`, from the first use | Button, dialog, card, text field |
| Component that knows about expenses, budgets or members | Its feature folder in `apps/web` | Expense form, month panel |
| Hook that loads or saves data | `packages/api-client` | Expenses of a month |
| Hook for interface behavior only | `packages/ui` | Phone or web layout |
| Money, budget, recurring or report rule | `packages/core` | Budget status |
| Input rules | `packages/schemas` | New expense |
| Showing amounts and dates | `packages/i18n` | €12.50 |
| Household check, error answers, leaving out deleted rows | One shared place in `apps/api` | Used by every route |

- **Shell and content are separate.** A dialog, panel or card takes its content from outside. The content, such as a form, does not know whether it is shown in a dialog or full screen.
- **Screens are built from `packages/ui`.** Do not style a raw `button`, `input`, `select` or `dialog` in a screen. If a base component is missing, add it to `packages/ui` and the kitchen sink first, and mention it in your plan.
- **Only `packages/ui` imports Radix and React DayPicker.** Screens use our components.
- **Icons come only from the `Icon` component.** Never paste SVG code or import an icon in a screen. The rules are in `docs/phases/phase-02.md`, section "Icons".
- **Fields and forms are separate.** Fields in `packages/ui` show a value, a label and an error. One shared TanStack Form setup in `apps/web` connects them to the form state and the Zod schema. Every form uses it.
- **A feature component needed by a second feature** moves to `apps/web/src/shared`. Do not copy it.
- **Do not generalize further than needed.** Add an option when a screen in the current phase needs it, not because it might be useful later.

## Money and dates

- Store money as a whole number of minor units with its currency code: 12.50 EUR is `1250` and `EUR`. Never use floating-point math for money.
- A refund is a negative amount in the same category.
- An expense date is a calendar date, `YYYY-MM-DD`, never a timestamp. The device fills it in; never derive it from the server's clock.
- "This month", the "today" mark and posting days use the household's time zone. Code in `core` receives today's date and never reads the clock.
- Fixed costs and income are posted by one shared function, called on opening the app and by the hourly job. Running it twice must change nothing.
- Budgets and alerts count everyday costs only, never costs posted by a fixed-cost rule or refunds of such costs.
- A savings target is never an expense and never changes income, total spent or left.
- Never convert or overwrite a stored amount because a display setting changed.

## Data safety

- The address names the household. The shared check proves that the signed-in person belongs to it, before anything else runs. Never take it from a request body.
- Check that every category, member and rule ID in a request belongs to that household. Add a test for the refusal.
- Every update or delete of an editable row checks its `version` in the same statement and raises it. If it does not match, save nothing and answer `edit_conflict` with the current row.
- Only `member` refers to a login. Expenses and other data refer to members.
- Deleting an expense or income sets `deleted_at`. Lists and totals exclude those rows.
- Change the database only through migrations. Never edit a migration that has run in production.
- Remove or rename a column in two releases: add and copy first, drop later.

## Public repository

The GitHub repository is public.

- Never commit secrets, `.env` files, database files, backups or real family data. Tests and sample data use invented names and amounts.
- Commit `.env.example` with names and no values.
- Never print secret values in logs, errors or chat.
- Never put a secret in the web app; users can read its build.

## Code

The full rules are in `docs/coding-standards.md`. The most important ones:

- Split files by responsibility. Over 300 lines is a warning, over 600 an error. **Only the owner can allow a larger file: stop, explain, and wait for a clear yes.**
- In the API, a request goes route, service, queries. Routes hold no rules and no database code.
- Never change a limit, switch off a check or weaken a test to make `bun run verify` pass.
- Strict TypeScript. No `any`, and no type assertion without a comment saying why it is safe.
- Validate every API input with Zod.
- The API returns error codes such as `invite_ended`, never sentences. The app translates them. Every failure uses the one shared shape with `code` and `requestId`.
- Log only IDs, route patterns, status and duration. Never log amounts, notes, names, emails, IP addresses, tokens or request contents.
- No interface text in components; use translation keys in the form `page.component.element`, such as `sign_in.form.title`.
- Every layout must also work right to left. Use start and end classes such as `ms-*` and `pe-*`, never left and right ones. The rules are in `docs/phases/phase-02.md`, section "Right to left".
- Components use design tokens, never color codes.
- Write a test for every money rule and every access rule.
