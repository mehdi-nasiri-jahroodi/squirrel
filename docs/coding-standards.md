# Coding standards

Read this before writing code. The aim: every file reads as if one careful developer wrote the whole project, and the owner can review it without knowing the backend well.

What a tool can check, a tool checks. The rest is checked by reading the changes once more before reporting.

## Files and functions

- **Split by responsibility, not by line count.** One file has one job that fits in a short sentence without "and".
- **Size is an alarm:**

| Size, without blank lines and comments | What happens |
| --- | --- |
| Over 300 lines in a file | Warning. Look for a second responsibility and split if there is one. Work can continue |
| Over 600 lines in a file | Error. `bun run verify` fails |
| Over 80 lines in a function | Warning. A long component often holds a smaller one, or logic that belongs in a hook |

- **Only the owner allows a file over 600 lines.** Stop, show how the file could be split and why you would rather keep it whole, and wait for a clear yes. Only then:
  1. add the file to `docs/large-files.md` with the reason and the date of the yes, and
  2. put the same reason in a comment at the top of the file.
- Never avoid the limit in another way: no cutting a file into `part-1` and `part-2`, no squeezed lines, no changed limits, no ignored folders.
- Generated files, such as database migrations, are left out of the check. Translation files are data and are left out too.

## Folders and names

Code is grouped by feature, not by kind of file.

```text
apps/api/src/
  features/expenses/
    expenses.routes.ts      Receives the request, checks the input, answers
    expenses.service.ts     Decides what happens; the rules of the feature
    expenses.queries.ts     Talks to the database, nothing else
    expenses.service.test.ts
  shared/                   Household check, errors, log line
  db/schema/                One file per table

apps/web/src/
  features/expenses/        Form, list, hooks used only here
  shared/                   Used by more than one feature

packages/core/src/
  amounts/                  One folder per topic, tests beside the code
  dates/
  index.ts                  The only file other packages import from
```

- File names are in lower case with hyphens: `expense-form.tsx`. Components are `ExpenseForm`, hooks `useExpenseForm`, functions start with a verb: `postDueRules`.
- Names say what something is in the words of the plan: expense, fixed cost, savings target. No `data`, `item`, `manager`, `handleStuff`, and no short forms.
- **One `index.ts` per package,** listing what others may use. None in the folders inside it, and none in a feature folder. A new package sets `"sideEffects": false` in its `package.json`, so the web build leaves out what a page does not use. A package with CSS lists its CSS files there instead.
- No file called `utils` or `helpers`. Name it after what it does, such as `budget-month.ts`.
- **Every fixed value has one place,** next to what it belongs to. Never write the same value twice; import it, also in tests.
  - Used in one file: a named constant at the top of that file, such as `WARNING_POINTS`.
  - Used in several files: a file named after the topic, such as `budget-status.ts`. No general `constants.ts`.
  - Read by a tool: in that tool's configuration, such as the request limit in `cloudflare.config.ts`.
- Named exports only, except where a tool needs a default export.
- No circular imports. A feature does not import from inside another feature.

## Backend

A request always takes the same path, so every feature reads the same way:

**route → service → queries**

- **Route:** checks sign-in, household and input, calls one service function, and answers. No rules and no database code.
- **Service:** the steps and rules in readable order. Money rules come from `packages/core`. It knows nothing about HTTP.
- **Queries:** one function for each question to the database. Every function takes the household ID and uses it.
- **Changes that belong together are saved together,** in one database batch.
- **Expected failures** are thrown as one shared error type with a code. One place turns them into answers. Do not catch an error only to log it and carry on.
- A query in a loop needs a reason. Usually one query can do it.

## Frontend

- A component shows things. Loading and saving is in a hook, rules are in `packages/core`.
- Server data stays in TanStack Query. Do not copy it into local state.
- Do not use an effect for something that can be calculated while rendering or done in the event itself.
- More than about seven props usually means two components, or content that should be passed in.

## Text keys

Every key in `packages/i18n/locales/` has three parts: **`page.component.element`**, such as `sign_in.form.title`.

- **Page:** where the text is shown. `common` if several pages use it, `ui` for the base components.
- **Component:** the part of the page, such as `form`, `email` or `sign_out`.
- **Element:** only one of these:

| Element | For |
| --- | --- |
| `title` | A heading |
| `text` | A sentence or description |
| `label` | The name of a field or icon, or a short word |
| `help` | A hint for a field or button |
| `action` | A button or link |
| `error` | Something went wrong |

- **A heading and a button never share a key,** even with the same English word. Other languages may need two.
- **Texts chosen by a code have two parts,** because the second is the code: `error.email_taken`, `form.required`, `category.groceries`. A new list of this kind is added to `CODE_LISTS` in `text-keys.test.ts`.
- All parts are in lower case with underscores. `text-keys.test.ts` refuses every other form. A new element needs the owner's yes.

## Code that reads as if a person wrote it

- **Comments say why, not what.** No comment that repeats the line below it, no banners, no notes about the change itself such as "added new function" or "as requested".
- **No code for imagined needs:** no unused options, no abstraction with a single user, no checks for cases the types already exclude.
- **No leftovers:** no dead or commented-out code, no debug output, no TODO without the phase it belongs to.
- **Follow the file you are in.** Before writing, read a neighboring feature and use the same patterns. If you want a better pattern, suggest it; do not mix two.
- **Plain over clever.** An early return instead of deep nesting. No nested ternaries.
- **No extra documents.** Do not write summary or guide files that nobody asked for.

## Tests

- A test name states the behavior: "a refund lowers the category total".
- Test what goes in and comes out, not how it works inside.
- Never weaken, skip or delete a test to make a check pass. If a test is wrong, say so and ask.

## Small changes

- Work in steps that can each be reviewed in about ten minutes. Suggest one commit for each step, with a message that says why.
- Do not mix a feature with cleaning up other code. Suggest the cleanup separately.

## Commits need the owner's yes

The owner reviews everything before it becomes part of the history.

1. Work on a branch named after the change, such as `add-expense-form`. GitHub refuses direct pushes to `main`.
2. When a step is finished and `bun run verify` passes, leave the changes uncommitted.
3. Say what changed, which files to look at first, and suggest the commit message.
4. Wait. Commit only after a clear yes to this commit, and only the files that were shown.
5. Push the branch and open a pull request. GitHub runs the jobs in `.github/workflows/verify.yml`. The last one, `verify`, passes only if all others did. A new check becomes a job there and is added to the `needs` of `verify`.
6. When all checks pass, ask for the merge.

- **One yes is for one commit.** It does not cover the next one. A yes to a plan or a phase is not a yes to commit.
- **If anything changes after the yes,** show it again and ask again.
- **Push, merge and deploy each need their own yes.** Merging into main also deploys, so say that when asking. The same goes for any command that changes the production database.
- **Never throw away or rewrite work without a yes:** no reset, no discarding of changes, no amending, no force push.
- Do not start the next step on top of unreviewed changes, unless the owner says so.

## Before reporting

Read the whole change once as a strict reviewer who did not write it. Fix what you find, then run `bun run verify`.

## Report at the end of each phase

In the chat, in plain words, on about one page:

1. **What works now,** and how the owner can try it.
2. **Files,** as a table: file, what it does in one sentence, new or changed.
3. **One request from start to end,** for the most important new backend part: which file it enters, what is decided where, what is saved.
4. **Look here first:** the three places where a mistake would hurt most, such as money, access to another household or deleting data, and which test covers each.
5. **Not as planned:** warnings that remain, files over 300 lines, new exceptions, new libraries, and what was not tested.

## How the checks are set up

Tried with Bun 1.5.0 in December 2026: the linter has all these rules built in and reads them from `bunfig.toml`.

| Rule | Level |
| --- | --- |
| `max-lines` 300, `max-lines-per-function` 80, `complexity` 12, `max-depth` 4 | Warning |
| `import/no-cycle`, `import/no-default-export`, `unicorn/filename-case`, `typescript/no-explicit-any`, `typescript/ban-ts-comment`, `no-nested-ternary` | Error |
| `no-restricted-imports` by file: routes cannot import queries or Drizzle; only `packages/ui` imports Radix, React DayPicker and icon files | Error |

- `scripts/check-styles.ts` refuses left and right, colors outside the tokens, and text sizes, corners and screen widths outside the list, in `apps/web` and `packages/ui`. It runs in `bun run verify`.
- One rule can have only one level, so `bun run verify` checks the 600 lines in a second run. That run uses `--no-inline-config`, so a comment in the code cannot switch it off, and leaves out only the files listed in `docs/large-files.md`.
- Another rule may be switched off for one line only, with the reason in the same comment. List each case in the phase report.
- Changing a limit or a rule needs the owner's yes.
