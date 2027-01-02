# Household expense app: phased build plan

Last updated: 2026-12-28

The app replaces the monthly Google Sheet with a shared household expense tracker. The web MVP is complete at the end of Phase 11; several currencies, Android, receipt scanning and paid plans follow without restructuring the repo.

## MVP scope

The MVP does everything the sheet does today, and starts empty: no historical import.

| In the sheet | In the app |
| --- | --- |
| One tab per month, copied by hand | Months exist automatically; pick one to view it |
| Fixed costs re-entered above the “Fix cost” line | Recurring costs that post themselves each month |
| Cost, category, description | Quick-add form: amount and category required, the rest optional |
| “Spend by”, which mixes payer and beneficiary | Two fields: **Paid by** (defaults to the signed-in person, editable) and **For whom** (optional) |
| Income, total spent, left, fixed and everyday costs | Month dashboard |
| Budget, everyday costs and what is left of the budget, per category | Category budgets |
| 2026 report tab | Report for a year or any other period: category by month, averages, shares, highest and lowest month |

One addition the sheet does not have: an optional monthly **savings target**, shown on the month screen.

Not in the MVP: several currencies, receipt scanning, native apps, a second language, bank connections, payments.

### Screens

| Screen | What it does | Phase |
| --- | --- | --- |
| Sign in, register | Google, or email with password | 3 |
| Household setup | Name, currency and members, on first use | 3 |
| People | Who is in the home. The owner invites, adds and removes access | 4 |
| Switching homes | Lists the homes of the person, and creates another one | 4 |
| Accept invite | Shows the household and member being joined | 4 |
| Add expense | Records an expense or refund | 5 |
| Expenses | Month list with filters, search, one-day view, edit and delete | 5 |
| Recurring | Fixed costs and, from Phase 9, fixed income in one place: list, add, edit, history | 7, 8, 9 |
| Month (home) | Income, total spent, left, category budgets, savings target, alerts | 9 |
| Budgets | Sets the category budgets and the savings target | 9 |
| Report | Category by month for a chosen period, with export | 10 |
| Settings | Household, members, categories, personal display | 11 |

The screens are drawn in [design/README.md](design/README.md), with their behavior and phase.

### Starting categories

New households start with these, taken from the sheet and editable later: Rent, Groceries, Shopping, Utilities, Health, Transport, Car, Dining out, Insurance, Pets, Subscriptions, Gifts, Childcare, Other.

The names are shortened so they fit on a phone button. Each covers the same costs as in the sheet: Rent includes mortgage, Health includes personal care, Dining out includes coffee and snacks, Subscriptions includes memberships, and Childcare includes school. Each category also has an icon.

The sheet’s few categories named after a person become “For whom”, and “Public Transportation” merges into Transport.

### Suggested categories

The app also knows 40 more categories, each with a name and an icon. They are not in the household until someone adds them, so the list stays short for those who do not need them.

| Group | Suggestions |
| --- | --- |
| Family | Clothes, School, Books, Toys, Baby, Parents |
| Food and drink | Coffee, Bakery, Drinks |
| Car and travel | Fuel, Parking, Car repair, Train, Bicycle, Taxi, Travel, Hotel, Holiday |
| Health and care | Pharmacy, Doctor, Dentist, Sport, Personal care, Hairdresser |
| Home | Furniture, Repairs, Cleaning, Garden, Laundry, Water, Heating, Electronics |
| Free time | Games, Cinema, Music, TV, Celebration |
| Other | Donation, Bank and tax, Work |

- **Adding one takes one tap** in Settings, Categories, “Add category”. The person can change its name and icon.
- **“Create your own”** comes after the suggestions, for anything that is missing. It asks for a name and an icon.
- **After adding, it is a normal category.** It can have a budget and be renamed, reordered or hidden, like the starting ones.
- **No category sits inside another.** Every expense has exactly one. Without a Clothes category, clothes go under Shopping.
- **Existing expenses do not move.** After adding Clothes, earlier clothes stay under Shopping unless someone edits them.
- **No doubles.** A suggestion the household already has is not offered again. If it was hidden, adding it brings back the same category with its history.
- **Names are translated** like those of the starting categories. A name the person has changed or written is shown as it is.
- **The list is part of the app,** not of the database. A row is created only when a suggestion is added.

## Build phases

Each phase is one prompt, one branch and one deploy. The agent reads AGENTS.md and one detailed phase file from the repo; the summaries below are the overview. Each phase file is written just before its phase starts. Start the next phase only when the “Done when” line is true on the live URL.

Phases 0 to 11 are the MVP. Phases 12 to 18 come later, in an order that can change.

### Phase 0: Skeleton and backups

- Create the squirrel monorepo with Bun workspaces, a pinned Bun version, shared config, and CI for type checks, lint, format and tests.
- Deploy a Worker that serves an empty React page and `/api/health`.
- Set up the checks from [coding-standards.md](coding-standards.md): file size, folders and names, and the path of a request.
- Add the shared error shape, the log line without personal data, the request limit, and Cloudflare’s Issues, as described in “Errors, logs, limits and monitoring”.
- Add the ignore rules, .env.example and secret scanning before the first push, because the repository is public.
- Add the database connection file, as described under Database connection.
- Set up the local database, a first migration, sample data and the reset script.
- Create the production D1 database and apply migrations on deploy.
- Add the backup command and test one restore, as described under Backups.

**Done when:** a push to the main branch updates the live page, the page shows the API’s health response, and a restore has worked once.

### Phase 1: Money logic

- Write the Zod schemas, money type and formatting helpers.
- Write the month, budget and report calculations as pure functions, with the month start day as an input.
- Cover refunds, fixed versus everyday costs, short months and empty months.

**Done when:** tests pass on two invented months and an empty one, and a private local check matches one real month from the sheet.

### Phase 2: Design system

- Add the light and dark colors, type and shapes from “Look and layout”, all stored in `packages/tokens`. Spacing and screen widths are Tailwind’s own.
- Set up i18next with `en.json` and layouts that also work right to left. Add a check to `bun run verify` that refuses left and right classes.
- Create `packages/ui`, the design system of the web app, with every base component in the “Component list” of [phase-02.md](phases/phase-02.md). No feature screen is built before it.
- Set up one shared way to build forms with TanStack Form, which connects the fields to the form state and the Zod schemas.
- Build the app frame: bottom bar on a phone, top bar on the web.
- Build a kitchen sink page at `/dev/kitchen-sink` showing every token and component state, with switches for light, dark and right to left. It exists only in development builds.

**Done when:** the kitchen sink shows every component in every state, a sample form and a sample dialog use only those components, and its address does not work on the live site.

### Phase 3: Sign-in and household

- Add Better Auth with Google, and email with password. Everyone with the link can register. App tables reference the internal user ID, never the Google ID or email, so a new sign-in method changes no app table.
- After a first sign-in without an invite, show household setup: name, currency, time zone and members. The currency is suggested from the time zone of the device and can be changed there. It stays empty for a place whose currency we do not support. Add the starting categories.
- Add the household check to every API route, including every category, member and rule ID sent by the app.

**Done when:** you can sign in, and tests prove one household can neither read another’s data nor attach its categories or members.

### Phase 4: Several homes and invites

- Let one login belong to several homes, as owner or as editor, and switch between them (owner, 2027-01-01).
- Let the owner invite an adult, already in the list or new, with a single-use link that expires after 7 days, through any messaging app.
- The invited person opens the link, signs in or registers, confirms, and joins as that member with edit access.
- Let the owner remove the access of an editor again. The person stays in the list.
- Skip household setup for anyone arriving by invite, so no extra household is created.
- Someone who already has a home keeps it and is in both.

**Done when:** a second person joins the first household from their own phone, and used or expired links are refused.

### Phase 5: Everyday expenses

- Build the add-expense form: amount, category, save. Date, “Paid by” and “For whom” are filled in automatically and can be changed; the note is optional.
- Show the four most used categories and “More”, which opens all of them without scrolling. The use of the whole home counts (owner, 2027-01-02).
- Offer only adults under “Paid by”, and everyone under “For whom”. The API refuses a child or pet as payer (owner, 2027-01-02).
- Add a refund switch, which saves the amount as negative. Nobody types a minus.
- Add “Refund” to an existing expense. It opens the form for a new entry with the same amount and category and today’s date; for a part refund the person lowers the amount. The original stays unchanged, so earlier months keep their totals.
- A refund is the same kind of cost as the original: money back from a car loan lowers the fixed costs and leaves the Car budget as it is. The app takes the kind from the original, so nobody has to choose it.
- The amount field shows 0.00 as a placeholder and takes only digits and a decimal separator. A digit beyond the decimals of the currency does not appear (owner, 2027-01-02).
- At that moment, a quiet hint says that thousands are written without a separator, because someone who means 1,250 would otherwise save 1.25. Pasted text never becomes another amount without a word. A pasted minus is refused with its own hint, and never turns on the refund switch by itself (owner, 2027-01-02).
- While a new expense is being saved, and after a lost answer, the form is locked until the app knows whether the expense is saved. “Try again” sends exactly the same (owner, 2027-01-02). The same holds for changing and deleting one.
- Check dates with the shared schema, which accepts only the years 2000 to 2099. It catches typos such as 0207-01-10.
- Build the month list with edit, delete, undo, filters by category and member, and a search that looks only through the month or day shown (owner, 2027-01-02). On the web it is a table whose first row adds an expense.
- Build the calendar that opens from the month name in Expenses, to jump to a month or see the expenses of one day.
- Warn when someone else changed an expense in the meantime, as described in “Two people editing the same entry”. Every later edit form uses the same check.
- Test the form with both adults for a week before continuing.

**Done when:** a normal expense takes three taps plus the amount on a phone, a refund lowers its category total, and of two people saving the same expense, the second one is told.

### Phase 6: Install and offline entry

- Make the web app installable.
- Save new expenses on the phone when there is no connection, show them as “Waiting”, and send them when the app is next open and online. The rules are in “Entering expenses offline”.
- Editing and deleting still need a connection, with a clear message.

**Done when:** the installed app opens in airplane mode, three expenses added there appear once each after reconnecting, even if sending is interrupted, and a refused entry stays visible.

### Phase 7: Fixed costs

- Add monthly and yearly fixed costs, with start and end, on a page called “Recurring”.
- Post them when the app is opened, with an hourly scheduled job as a backup, as described in “Posting fixed costs and income”. Both catch up on missed months.
- Deleting one posted cost skips it for that month only.
- Test a refund of a fixed cost in the same month: it is saved, counts as fixed, and the month’s posting still happens exactly once.

**Done when:** a new month shows its fixed costs, opening the app and running the job at the same time creates no duplicates, a month missed by the job is filled in on opening, and a deleted rent does not come back.

### Phase 8: Editing fixed costs

- Create versions automatically on edit: from next month, this month, a future month or a past month.
- Show the preview of affected expenses on the same screen, before saving, and the change history.

**Done when:** a rent change works when set three months ahead and three months back, and a hand-edited month stays unchanged.

### Phase 9: Income, budgets and month dashboard

- Add monthly income, for one member or the whole household, and category budgets that carry forward until changed.
- Add fixed income to the Recurring page, with a choice between income and cost when adding. It posts itself each month, reusing the posting and editing logic from Phases 7 and 8.
- Show income, total spent, left, fixed costs and everyday costs.
- Show budget, everyday costs and what is left of the budget per category, with the budget alerts and spending-pace notice.
- Add the optional savings target: a usual monthly amount, and a different amount for a single month.
- Let the month panel switch to a grid of twelve months, each with the amount left, to change the month on this screen. It reuses the month grid from Phase 5, without days.
- Give the month screen useful content before budgets or expenses exist, as described in “Month screen without data”.

**Done when:** the same entries give the same totals as the sheet’s month summary, a car loan does not use up the Car budget, a salary appears in a new month without manual entry, and changing the savings target for one month leaves the other months unchanged.

### Phase 10: Report

- Show category by month, totals, averages, shares, and highest and lowest month, for a period the person chooses.
- Offer this month, last 3, 6 and 12 months, this year, and a custom period between any two dates.
- Add three charts to switch between: months, trend and ranking, as described in “Report charts”.
- Add a breakdown by “For whom”, and filters by category and by who paid.
- Add CSV export of the shown period.
- As the last step, add periods longer than 12 months, with one column a year.
- Check the dates of a custom period with the shared schema, and refuse a start after the end.
- Decide how months that have not started are named; “so far” fits only the running one.
- Measure the computing time on Cloudflare. If it is too slow, look up the budget month of each different date only once, or do sums in SQL first.

**Done when:** “This year” covers every figure in the 2026 report tab, a custom period gives the same total as the expense list for those dates, and missing months are handled.

### Phase 11: Settings and family trial (MVP complete)

- Add household settings: name, month start day, first warning day, usual savings target, members and categories.
- Build the categories editor: rename, change icon, reorder, hide, add from “Suggested categories” with one tap, or create an own category.
- Add personal settings: language, date format and theme.
- Add “Export data”, as described in “Export and account deletion”.
- Lock the display currency once data exists, until Phase 12.

**Done when:** two people use the app for one full month without opening the sheet.

### Phase 12: Several currencies

- Let an expense, fixed cost, income or budget use its own currency.
- Let the household change its display currency and enter the exchange rates it needs.

**Done when:** changing the display currency twice and back leaves every stored amount unchanged and restores the original totals.

### Phase 13: Android app

- Add the Expo app using the existing schemas, core, client and tokens. Its base components are written for native, with the same names and options as in `packages/ui`.
- Use the same icon package as the web app, through an `Icon` component with the same names.
- Add Google sign-in through [Better Auth’s Expo plugin](https://better-auth.com/docs/integrations/expo), which returns to the app by deep link and keeps the session in secure storage.
- Rebuild the main screens natively, with offline entry and a home-screen quick-add shortcut.

**Done when:** the installed Android build covers sign-in, daily entry and the month dashboard.

### Phase 14: Receipt scanning

- Take or upload a photo, extract shop, date and total, and suggest a category.
- Always show the result for confirmation before saving.
- Compare on-device text recognition with a hosted model on 30 real receipts before choosing.

**Done when:** the total is right on at least 27 of those 30 receipts.

### Phase 15: More languages

- Add a second language, with translated starting and suggested categories.
- Test a full right-to-left layout.

**Done when:** switching language leaves no untranslated text or broken layout.

### Phase 16: More ways to sign in

- Buy a domain and add email-code sign-in, linked to existing users by verified email.
- Confirm email addresses, let people reset a password, and join Google and a password in one login. Passwords themselves exist since Phase 3.
- Add passkeys: signing in with a face, a fingerprint or the PIN of the device, on the web and on phones. Only after the move to our own domain, because a passkey belongs to one web address and would stop working. Someone who loses the device needs another way in. Better Auth has a plugin for it.

**Done when:** an existing Google user can sign in by email code and sees the same household.

### Phase 17: Public release

- Add account deletion, as described in “Export and account deletion”, a privacy policy, a review of all request limits, automatic off-site backups, and monitoring of browser errors and uptime with email alerts, as described in “Errors, logs, limits and monitoring”.
- Registration is open since Phase 3. If the link is shared with strangers earlier, account deletion and the privacy policy are needed earlier too.
- Publish on Google Play, then decide on iOS.

**Done when:** a stranger can sign up, use the app, export their data and delete the account without help.

### Phase 18: Paid plans

- Start only after free users stay active.
- Choose a web payment provider, and check Google Play’s current billing rules for subscriptions used in the Android app.
- Decide what stays free, and which extras stop when a household's plan ends.

Decided on 2026-12-31, so that earlier phases do not get in the way. Nothing is built for it before this phase:

- **The household pays, not the person.** One subscription covers all its members, so everyone sees the same features in the shared data.
- **Roles and paid plans stay separate.** `owner` says what someone may do in the household; the plan says what the household has bought. Never use a role to unlock a paid feature.
- **Nobody is locked out of their own data.** When a plan ends, only the paid extras stop. Seeing and exporting everything stays possible.
- **Think before giving a costly feature away for free,** because taking it back later upsets people. Before releasing one that costs money for each use, such as receipt scanning, ask the owner whether it stays free.

The API checks the plan in the same shared place as the household, added in Phase 3. Hiding a feature in the app is only a hint, never the lock.

**Done when:** a test household can subscribe, cancel and keep access to its data.

## Stack

TypeScript runs everywhere, so types and business rules are written once. One Cloudflare Worker serves both the API and the built web app, which keeps them on one origin and avoids CORS setup.

| Part | Choice | Why |
| --- | --- | --- |
| Repo | Bun workspaces + Turborepo | One install for all apps; less configuration than Nx for a one-person project |
| Code checks | bun check, bun lint, bun fmt | Replace separate type-check, ESLint and Prettier packages across the repo |
| API | Hono on Cloudflare Workers | Runs on Workers and Node; its typed client shows API changes as compile errors in web and mobile |
| Database | Cloudflare D1 (SQLite) | Relational data, no server to run, exportable as SQL |
| Database access | Drizzle ORM + migrations | Schema in TypeScript; eases a later move to Turso or Postgres |
| Validation | Zod | The same schemas check forms and API input |
| Sign-in | Better Auth, with Google and with email and password. A Durable Object hashes the passwords | Users stay in our own database; other sign-in methods can be added later. Hashing takes about 100 ms, more than a request may use on the free plan |
| Email | Resend | Not in the MVP; added with email codes |
| Web | React + Vite, installable as a PWA | The app sits behind a login, so it needs no server rendering |
| Server state | TanStack Query | Same caching approach in web and mobile |
| Styling | Tailwind on web, NativeWind on mobile | Shared design tokens; components stay separate |
| Design system | Our own components in `packages/ui`, in the Material 3 Expressive style | Each base component exists once, separate from the screens that use it |
| Component behavior on web | Radix | No look of its own; handles focus, keyboard and screen readers; small and widely used |
| Calendars on web | React DayPicker | Radix has no calendar; covers one day and date ranges |
| Icons | `@material-symbols/svg-500` | Google’s Material Symbols as SVG; one package for web and mobile, only used icons are shipped |
| Pages with addresses | TanStack Router | Same family as Query and Form; routes are written in code, and links are checked |
| Forms on web | TanStack Form | Our fields are registered once for all forms; works with Zod and checks field names |
| Mobile | React Native + Expo | One codebase for Android and later iOS |
| Tests | bun test for everything | API tests use Cloudflare’s test server, which runs the real Worker with a local D1. Playwright opens the real page in a browser for end-to-end tests |

Bun is the default tool in every package. The API, web and mobile apps each need a few tools beside it; the appendix lists them.

A landing page, if needed, becomes a separate app in the same repo (Next.js or Astro).

## Costs and free limits

Hosting is free for a household and for early users, but not at any scale. The first likely bill is Workers Paid, from $5 a month.

| Service | Free allowance | First paid step |
| --- | --- | --- |
| [Workers](https://developers.cloudflare.com/workers/platform/pricing/) | 100,000 requests a day, 10 ms CPU per request; static files unlimited | From $5 a month |
| [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/), for passwords | 100,000 requests and 13,000 GB-seconds a day; 30 seconds CPU per request | Included in Workers Paid, up to a limit |
| [D1](https://developers.cloudflare.com/d1/platform/pricing/) | 5 million rows read and 100,000 written a day, 5 GB stored | Included in Workers Paid |
| [Resend](https://resend.com/pricing) | 100 emails a day, 3,000 a month | $20 a month |
| [Expo builds](https://expo.dev/pricing) | 15 Android and 15 iOS builds a month | $19 a month |

At the D1 daily limit, queries return errors until the reset at 00:00 UTC; nothing is billed.

Three costs fall outside the free tiers:

- **A domain, before anyone else can use email codes.** Without a verified domain, Resend [delivers only to the account owner’s address](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain). The MVP sends no email, so it needs no domain.
- **Google Play: [$25 once](https://support.google.com/googleplay/android-developer/answer/6112435).** Installing a build directly on your own phone needs no Play account.
- **Apple: about $99 a year**, only when publishing to the App Store (approximate, not checked).

## Monorepo layout

Apps hold screens and routes; packages hold everything two apps could need. `apps/mobile` is added in Phase 13 without moving existing code.

```text
apps/
  api/          Hono Worker: routes, auth, D1 access, serves the web build
  web/          React + Vite PWA, plus the dev-only kitchen sink
  mobile/       Expo app (Phase 13)
packages/
  schemas/      Zod schemas and inferred types
  core/         Money, budget, recurring and report logic; no I/O
  api-client/   Typed Hono client and TanStack Query hooks
  i18n/         locales/en.json and other languages, date and currency formatting
  tokens/       Colors, type scale and corners for Tailwind and NativeWind
  ui/           Design system: base components of the web app (from Phase 2)
  config/       Shared TypeScript and lint settings
```

Four rules keep the sharing clean:

- `core` and `schemas` never import React, Hono or Cloudflare code.
- The database schema stays in `apps/api`; clients see only the Zod types.
- Web and mobile share logic, data hooks and tokens, not UI components. The same component has the same name and options on both.
- `ui` holds base components only and knows nothing about expenses or budgets. Components that do stay with their feature in `apps/web`.

## Data model

All financial data belongs to a household, not to a user. A member is a person or pet in the household; only some members are linked to a login. One login can belong to several households, as owner or as editor (owner, 2027-01-01).

Rules every phase follows:

- **Money is an integer in minor units** (cents), stored with its currency code. No floating-point math.
- **A refund is a negative amount** in the same category, so it lowers spending.
- **An expense date is a calendar date** (`YYYY-MM-DD`), not a timestamp, so time zones never move it to another month. The device fills in its own day; the server never decides it. See “Dates and time zones”.
- **Every query is scoped by household.** The address names it, and one shared check proves that the signed-in person belongs to it before anything else runs. It is never taken from the request body.
- **Every ID sent by the app is checked.** A category, member or rule must belong to the same household. Example: a request naming another family’s category is refused. The database checks it too: `member` and `category` have a unique key on `household_id` and `id` together, and tables that refer to them use both columns.
- **Budgets and alerts count everyday costs only.** Everything posted by a fixed-cost rule is left out, and so is a refund of such a cost. Example: a 250 car loan does not use up a 100 Car budget.
- **A savings target is never an expense.** It does not change income, total spent or left; it only marks the part of “left” the household wants to keep.
- **A recurring rule posts at most one expense a month**, enforced by a unique key on series and month. Example: if the hourly job runs twice, or two people open the app at the same moment, January still has one rent.
- **Deleting an expense hides it and keeps the row.** This allows undo, and automatic posting sees that the month was handled, so a deleted rent does not come back.
- **Editing a fixed cost creates a new version automatically**, so months before the change keep their amounts. Example: rent is 1,000 until June and 1,100 from July.
- **The device creates the ID of a new expense**, so sending it twice after a lost connection saves it once.
- **“For whom” empty means the whole household.** “Created by” is recorded automatically.
- **Index expenses on household and date.** Like the index of a book, it finds one family’s January directly instead of reading every row, which also keeps D1 row reads low.

### Dates and time zones

The server’s clock is in UTC, one or two hours behind Berlin. An expense at 00:30 on February 1 in Berlin is still January 31 for the server. Three kinds of time keep this from going wrong:

| What | Whose clock | Stored as |
| --- | --- | --- |
| Day of an expense | The device of the person entering it | Calendar date; can be changed in the form |
| “This month”, the “today” mark, spending pace, posting day of fixed costs | The household’s time zone | Not stored; worked out when needed |
| When a row was created or changed | The server | UTC time, for history only |

- **The time zone is set once, with the household.** It is read from the device and can be corrected on the setup screen. There is no setting for it afterwards. If the family moves, only the moment a day begins is off by a few hours; stored dates never change.
- **While traveling,** an expense gets the local day of the place where it is entered.
- **Calculations never read the clock themselves.** They receive today’s date, so they can be tested for any day.

### Posting fixed costs and income

A fixed cost or salary is one row, a rule. Posting means creating the expense or income for a month from it. Two things start it, and both run the same code:

1. **Someone opens the app.** Before the month is shown, the app asks the server to post whatever is due for this household.
2. **An hourly job on the server** (a Cloudflare Cron Trigger, like an alarm clock) does the same for households where nobody opened the app.

- **There is one job for the whole app,** not one for each household. It asks the database a single question: which rules have a `next_post_on` that has arrived in their household’s time zone? Usually the answer is none.
- **Hourly, not daily,** because the day begins at a different hour in each time zone. This also spreads the work: with one daily run, every household would be handled at once.
- **Limited work per run.** The job handles a fixed number of rules, oldest first. The rest follow in the next run or when someone opens the app.
- **Posting and moving `next_post_on` forward happen together,** in one database batch, so a failure leaves neither half done.
- **A missed or repeated run does no harm.** Missed months are posted later with their correct dates. The unique key prevents doubles.
- **Reading never posts.** Opening the app sends a separate request for posting. If it fails, the month is still shown.

The free plan allows [5 cron triggers and 10 ms of CPU a run](https://developers.cloudflare.com/workers/platform/limits/), for up to 15 minutes; waiting for the database does not count as CPU. One trigger is used.

### Entering expenses offline

Only adding an expense works without a connection. Editing or deleting a saved expense, budgets and reports need one, and say so.

1. The expense is saved in a queue on the device, with an ID made there, and shown as “Waiting”.
2. The queue is sent, oldest first, when the app opens, comes back to the front, or gets its connection back while open.
3. The server saves it. If it already has that ID in the same household, it answers as if it had just saved it, so nothing is doubled. If the content differs and nobody has changed the saved one since, it answers `edit_conflict`, so a correction made after a lost answer is not lost. The form of the web app never causes this: after a lost answer it is locked and sends the same content again. Phase 6 decides whether a waiting entry that was already sent can still be edited.

| | Web app | Android app (Phase 13) |
| --- | --- | --- |
| Opening without a connection | A service worker keeps the app’s files on the device | Always works, because it is installed |
| Where the queue is kept | The browser’s database (IndexedDB) | A small database on the phone |
| Sending while the app is closed | No; it waits until the app is opened | Not in the first version |

- **The queue is written once,** in `packages/api-client`. Each app only gives it a place to store entries.
- **Categories and members are kept on the device,** so the form works offline.
- **Waiting expenses can be edited or removed** on the device, because the server does not have them yet.
- **Totals leave them out** until they are saved. A line says how many are waiting.
- **Nothing is dropped silently.** If the server refuses an entry, it stays in the list as “Not saved”, with the reason and the choice to edit or remove it.
- **The queue belongs to one login and household.** If the session has ended, entries wait until the same person signs in. Signing out warns when entries are still waiting.
- **Limit on the web:** a browser can delete its data, for example when the user clears it or after a long time without use. The app asks the browser to keep it and recommends installing.

### Two people editing the same entry

Everything people can edit has a `version` number. It stops one person from overwriting the other’s change without knowing.

1. Opening the edit form keeps the version it was loaded with, such as 3.
2. Saving sends that number. The server saves only if the row still has version 3, and makes it 4. Check and save are one database command, so nobody can slip in between.
3. If the version has changed, nothing is saved and the server answers `edit_conflict` with the current entry.

- **What the person sees:** “This expense was changed while you were editing.” The current values are shown, and what they typed is kept. They choose “Keep what is saved” or “Save my change” (owner, 2027-01-02). “Save my change” sends the new version number, so a third change is noticed too.
- **Time does not matter.** It works the same after five seconds or five hours.
- **Deleting follows the same rule.** If someone changed the entry before, it is not deleted. The app shows what is saved now and asks whether to delete it anyway: “Keep expense” or “Delete expense” (owner, 2027-01-02). If the entry was already deleted, the app says so.
- **Automatic posting does not raise a rule’s version** when it moves `next_post_on` forward, so it never causes a conflict for someone editing the rent.
- **New entries need no version,** including those added offline.

### Export and account deletion

**Export, Phase 11.** Under Settings, “Export data” downloads everything of the household as one zip file with CSV files for a spreadsheet: expenses, income, fixed costs and fixed income, budgets and savings targets, categories, and members.

- It is separate from the report’s CSV, which holds only the period shown.
- Dates are written as `YYYY-MM-DD` and amounts as plain numbers with a currency column. Names are used instead of internal IDs.
- The file is put together on the device from several smaller requests, because one server request has little computing time.
- Text that starts with `=`, `+`, `-` or `@` is written so that a spreadsheet does not run it as a formula.
- Login data, invite links and deleted entries are left out.
- It is for reading and keeping. It cannot be loaded back into the app; the database backup is for that.

**Account deletion, Phase 17,** before strangers can sign up. It deletes the person’s login, not the family’s history.

| Who deletes the account | What happens |
| --- | --- |
| One of several people with a login | The login, email, sessions and personal settings are deleted. The member stays without a login and without a role, like a child, so all expenses keep their “Paid by” and “For whom” |
| The owner, while others have a login | Same, after choosing another person as owner |
| The last person with a login | The whole household is deleted with everything in it, after a clear warning and an offer to export first |

- **Someone in several households** goes through this table for each of them.
- **Only the owner can delete the household.** An editor can delete only their own account. The API checks the role, not just the screen. Decided by the owner on 2027-01-01.
- **The name in the household** is the only personal detail left. The person can have it replaced by “Former member” while deleting.
- **Deletion is final** and asks for confirmation. Here rows are really removed, not hidden.
- **Backups** still contain the data until they expire. The privacy policy says for how long.
- After a restore from a backup, accounts deleted since then are deleted again.
- To make this possible, only the `member` table points to a login; expenses and all other data point to members.

### Editing a fixed cost

The user only edits the fixed cost and saves. The app closes the old version and starts the new one behind the scenes, whichever field changed: amount, day, category, description, payer or “For whom”.

On saving, the app asks when the change applies from:

- **Next month:** the default.
- **This month:** updates this month’s expense if it is already posted.
- **A future month:** for a change known in advance. It waits as “scheduled”, can be edited or cancelled, and takes effect without a reminder.
- **A past month:** for a change that was missed. The app adjusts the expenses already posted since that month.

Changes to posted expenses follow four rules:

- Before saving, the app shows which months will change, with old and new amounts.
- An expense edited by hand keeps its values, and the preview marks it as skipped.
- A change applies until the next existing version, so a backdated edit does not overwrite a later one.
- A refund of a fixed cost never changes with the rule. It is recognized by its empty `recurring_month`.

The list shows a scheduled change under the current amount, such as “950 from May”. The fixed cost shows a simple history, such as “1,100 from July, 1,000 before”.

**Fixed income works the same way.** A salary is defined once, posts every month, and an edit offers the same start dates, preview and history. Deleting one posted month skips only that month.

### Report periods

- **Ready-made periods use whole budget months** and end with the current one. “Last 6 months” in December means July to December; in February 2028 it means September 2027 to February 2028.
- **A period may cross into another year** at any point, such as two months of 2027 and four of 2028. The headings then include the year, and nothing else changes.
- **The current month is marked “so far”.** It counts in the total, but not in the average, the highest or the lowest month.
- **A custom period can start and end on any day.** If it touches up to 12 budget months, the report has one column a month. A longer period has one column for each year of budget months: with start day 25, the year 2027 runs from 25 December 2026 to 24 December 2027. Months that are only partly included are marked and treated like the current month.
- **In a longer period, a year that is only partly included is marked** with its months, such as “2027, Nov to Dec”. It counts in the total, but not in the average a year, or the highest or lowest year. Without at least one whole year, the average is shown a month.
- **“Left” needs whole months**, because income belongs to a month and not to a day. A custom period that cuts through a month does not show it.
- **One month or less** shows amounts and shares only, without month columns.
- **The report counts fixed and everyday costs together**, unlike budgets.
- **Shares add up to 100%.** A category that refunds bring below zero has no share and is left out of the sum.

### Report charts

Each chart answers its own question. The table with exact amounts stays below the chart on the web.

| Chart | Question | How it is drawn |
| --- | --- | --- |
| Months | How much was spent each month? | One column a month, or a year in long periods, split into fixed and everyday costs |
| Trend | Is a category going up or down? | One line a category. The chosen one is indigo with its amounts; up to three others are grey, for comparison |
| Ranking | Where does most of the money go? | One bar a category, from highest to lowest, with amount and share |

- **Months opens first.** For one month or less, Ranking opens first and Months is hidden.
- **Trend needs at least three columns** and is hidden otherwise.
- **The running month** is dashed in Months, and its part of the line is dashed in Trend.
- **The filters and “For whom” apply to every chart.** With “For whom”, Trend and Ranking show people instead of categories.
- **A total below zero**, caused by refunds, is written as an amount without a bar.
- **No ring or pie chart.** Small categories are hard to compare in it, and Ranking answers the same question.

Periods are chosen only here. The month screen chooses one month, and Expenses one month or one day.

### Currencies and exchange rates

Every stored amount keeps its own currency forever. The household has one display currency, and other amounts are converted only when shown.

Example: the display currency is EUR and the records contain USD and TRY. The household enters one rate for USD to EUR and one for TRY to EUR. If it later switches to GBP, the app asks for USD, TRY and EUR to GBP.

- **The app asks only for the rates it needs**, by checking which currencies exist in the data.
- **Conversion is always direct**, from the original currency to the display currency. Rates are never multiplied in a chain.
- **Converted amounts are marked approximate**, because one rate covers all past dates.
- **A missing rate never produces a wrong total.** Those amounts appear in their own currency, are left out of totals, and the screen says so.
- **Correcting a rate** changes what is shown, not what is stored.
- **Decimals come from our own list** in `packages/schemas`, not from the browser. Browsers and servers disagree for some currencies, which would change stored amounts. Supported at first: EUR, USD, GBP, CHF, TRY, CAD, AUD, SEK, NOK, DKK, PLN, CZK, AED, CNY, INR with two decimals, JPY and KRW with none. Never change the decimals of a currency once amounts are stored in it.

The currency fields exist from the start; the settings and conversion arrive in Phase 12.

### How the tables connect

![Database tables and how many of each](images/database-relations.png)

The same relations as text, for tools that cannot read the picture. If the two ever differ, the text is correct; update both together.

```mermaid
erDiagram
    user ||--o{ session : "signs in on devices"
    user ||--o{ account : "has sign-in methods"
    user ||--|| user_settings : "has"
    user |o--o{ member : "is the login of"

    household ||--|{ member : "has"
    household ||--o{ invite : "has"
    household ||--o{ category : "has"
    household ||--o{ expense : "has"
    household ||--o{ recurring_rule : "has"
    household ||--o{ income : "has"
    household ||--o{ income_rule : "has"
    household ||--o{ budget : "has"
    household ||--o{ savings_target : "has"
    household ||--o{ exchange_rate : "has"

    member ||--o| invite : "is invited by"
    member ||--o{ expense : "paid_by"
    member |o--o{ expense : "for_whom"
    member |o--o{ expense : "created_by"
    member ||--o{ recurring_rule : "paid_by"
    member |o--o{ recurring_rule : "for_whom"
    member |o--o{ income : "received by"
    member |o--o{ income_rule : "received by"

    category ||--o{ expense : "groups"
    category ||--o{ recurring_rule : "groups"
    category ||--o{ budget : "is limited by"

    recurring_rule |o--o{ expense : "posts"
    income_rule |o--o{ income : "posts"
```

How to read it: `||` is exactly one, `|o` or `o|` is none or one, `o{` is none or many, `|{` is one or many. The table on the "many" side stores the ID of the other one. Labels such as `paid_by` name the field.

“One” and “many” work like this:

| Question | Answer |
| --- | --- |
| How many categories can a household have? | Many; each category belongs to one household |
| How many categories can an expense have? | Exactly one; a category can have many expenses |
| How many budgets can a category have? | Many over time, but one per starting month; each budget covers one category |
| How many savings targets can a household have? | Many over time: one usual amount per starting month, and at most one exception per month |
| Who is attached to an expense? | One payer, and optionally one member it was for |
| How many expenses come from a fixed cost? | Many, at most one a month; an everyday expense has no fixed cost |
| How many logins can a member have? | None or one; a child or pet has none |
| How many households can a login belong to? | Many, with one member in each. It can own at most 10 |
| Whose is an income? | One member’s, or the whole household’s; a member can have many incomes |
| How many incomes come from a fixed income? | Many, at most one a month; a one-off income has no rule |

A shopping trip that covers two categories is entered as two expenses.

### Every field

Every app table except `user_settings` has an `id` (text). Every app table has `created_at` and `updated_at`, and every table people can edit has a `version` (number, starts at 1); they are not repeated below. “Optional” means the field may be empty.

**user** (created by [Better Auth](https://better-auth.com/docs/concepts/database); one row per person who signs in)

| Field | Type | Meaning |
| --- | --- | --- |
| id | text | Internal ID used by all other tables |
| name | text | Full name as Google provides it or as typed when registering; there is no username and no separate first or last name |
| email | text, unique | Email address of the login |
| emailVerified | yes/no | Whether the address is confirmed |
| image | text, optional | Profile picture URL |

Better Auth also creates **session** (one row per signed-in device), **account** (one row per sign-in method, such as Google; for a password only its hash) and **verification** (short-lived codes). The app never edits these directly.

**household**

| Field | Type | Meaning |
| --- | --- | --- |
| name | text | Name shown in the app, such as “Our home” |
| display_currency | text | Currency used for totals and as the default for new entries, such as EUR |
| time_zone | text | Decides when a day and month begin for the household, such as Europe/Berlin; set once at setup |
| month_start_day | number, 1 to 31 | Day the budget month starts; default 1. Uses the last day in shorter months |
| first_warning_day | 1, 8, 15 or 22 | Day of the budget month from which amber can appear; default 8. Added in Phase 9 |

By default a budget month is a normal calendar month. A household paid on the 25th can set `month_start_day` to 25, so January 25 to February 24 becomes one budget month.

- **Name:** a start day from 1 to 15 uses the starting month; a later one uses the next month. January 25 to February 24 is therefore “February”. The app shows the exact dates beside the name.
- **Scope:** income, budgets, the savings target, the dashboard, alerts and the report all use the budget month.
- **Fixed costs:** they still post on their calendar day, and the posting date decides which budget month they count toward.
- **Changing the day:** expenses keep their dates and are regrouped, including past months. The app says so before saving.

**exchange_rate** (added in Phase 12)

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Each household sets its own rates |
| from_currency | text | Currency of the stored amount, such as USD |
| to_currency | text | Display currency, such as EUR |
| rate | decimal text | Value of 1 unit of from_currency; stored as text to avoid rounding errors |

Each household has at most one rate for each pair of currencies.

**member**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | The household this member belongs to |
| user_id | → user, optional | Set only if this member signs in; unique together with household_id, so a login can belong to several households but is only once in each |
| display_name | text | Short name shown in the household; can differ from the Google name |
| type | adult, child, pet | What kind of member this is |
| role | owner, editor; optional | Permissions; empty for members without a login |
| archived_at | time, optional | Hides a former member but keeps their history |

**invite**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Household being joined |
| member_id | → member | Member the new login will be attached to. Unique together with household_id, so a new invite replaces the one before |
| token_hash | text, unique | Hash of the secret in the link; the secret itself is not stored |
| expires_at | time | 7 days after creation |
| used_at | time, optional | Set on acceptance, so the link works once |

**category**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Each household has its own list |
| default_key | text, optional | Identifies a starting or suggested category, so its name can be translated and it is not added twice; empty for an own category |
| name | text, optional | Custom name; replaces the translated one |
| icon | text, optional | Name of the chosen icon; empty means the one that belongs to default_key |
| sort_order | number | Position in lists |
| archived_at | time, optional | Hides the category but keeps old expenses valid |

A household has each `default_key` at most once, enforced by a unique key.

**expense**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Owner of the expense |
| date | date | Day the money was spent |
| amount_minor | whole number | Amount in cents: 12.50 is stored as 1250; negative for a refund |
| currency | text | Original currency; defaults to the display currency and never converted |
| category_id | → category | What kind of cost it is |
| description | text, optional | Shop or note |
| paid_by | → member | Who paid, an adult; defaults to the signed-in person |
| for_whom | → member, optional | Who it was for; empty means everyone |
| created_by | → member, optional | Who entered it; empty when posted automatically |
| recurring_rule_id | → recurring_rule, optional | Set for fixed costs and for refunds of them; an expense with it counts as fixed |
| recurring_series_id | text, optional | Copied from the rule; the same across its versions. Empty for a refund |
| recurring_month | month, optional | With the series ID, prevents posting twice. Empty for a refund, so it neither blocks the month’s posting nor counts as it |
| manually_edited | yes/no | Set when a posted fixed cost is changed by hand, so rule edits skip it |
| deleted_at | time, optional | Hides the expense from lists and totals; the row stays |

The four fields from `recurring_rule_id` to `manually_edited` are added in Phase 7. A column added later can refer only to the ID of the rule, not to household and ID together. So the API makes sure that both belong to the same household: it copies the ID from a rule or an original it has checked, and never takes it from the app.

**recurring_rule**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Owner of the rule |
| series_id | text | Shared by all versions of the same fixed cost |
| amount_minor, currency | whole number, text | Same format as in expense |
| category_id | → category | Copied to each posted expense |
| description | text | Such as “Rent” |
| paid_by, for_whom | → member | Copied to each posted expense; for_whom is optional |
| frequency | monthly, yearly | Yearly posts once a year, in the start month; for costs such as car tax |
| day_of_month | number | Posting day; uses the last day in shorter months |
| start_month | month | First month to post |
| end_month | month, optional | Last month to post; empty means ongoing |
| next_post_on | date, optional | Next day this rule posts, as a calendar date; empty when it has ended. Indexed, so the hourly job finds what is due without reading every household |

**income**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Owner of the income |
| month | month | Month it counts toward |
| amount_minor, currency | whole number, text | Same format as in expense |
| source | text, optional | Such as “Salary” |
| member_id | → member, optional | Who received it; empty means income shared by the household |
| income_rule_id | → income_rule, optional | Set when posted automatically |
| income_series_id | text, optional | Copied from the rule; with the month, prevents posting twice |
| manually_edited | yes/no | Set when a posted income is changed by hand, so rule edits skip it |
| deleted_at | time, optional | Hides the income from totals; the row stays |

**income_rule** (fixed income, such as a salary)

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Owner of the rule |
| series_id | text | Shared by all versions of the same fixed income |
| member_id | → member, optional | Copied to each posted income |
| amount_minor, currency | whole number, text | Same format as in expense |
| source | text | Such as “Salary” |
| start_month | month | First budget month to post |
| end_month | month, optional | Last budget month to post; empty means ongoing |
| next_post_on | date, optional | Next day this rule posts, as a calendar date; empty when it has ended. Indexed, so the hourly job finds what is due without reading every household |

It posts once at the start of each budget month. One-off income, such as a bonus, is entered by hand without a rule.

**budget**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Owner of the budget |
| category_id | → category | Category the budget is for, everyday costs only |
| amount_minor, currency | whole number, text | Budget for one month |
| effective_from | month | Applies from this month until a newer row replaces it |

**savings_target**

| Field | Type | Meaning |
| --- | --- | --- |
| household_id | → household | Owner of the target |
| kind | usual or single_month | Usual applies from its month onward; single_month applies to that month only |
| month | month | First month of a usual amount, or the one month of an exception |
| amount_minor, currency | whole number, text | Amount to keep; 0 means no target |

A household has at most one row per kind and month. For any month, the app uses its exception if there is one, otherwise the latest usual amount that started in or before that month. Example: the usual target is 500 and March is set to 200. March uses 200 and April uses 500 again. Changing the usual amount applies from the chosen month and leaves earlier months as they were.

**user_settings**

| Field | Type | Meaning |
| --- | --- | --- |
| user_id | → user | One row per person; also the row’s ID |
| language | text | Such as en |
| date_format | text | How dates are displayed |
| theme | system (default), light, dark | Appearance |

## Brand and budget alerts

The brand color is indigo (nili, the Persian indigo dye) on a very light indigo page. The app should feel calm to open, but never hide overspending.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| brand | #3F3D9E | #5B58C9 | Month panel, main buttons, chosen category; text on it is white |
| brand-text | #3F3D9E | #B9B7F5 | Links, spending line and budget bars that are on track |
| brand-tint | #D2CFF9 | #312F5C | Selected navigation item, notices, setup steps, new-expense row |
| on-brand-tint | #26247A | #DEDCFF | Text and icons on brand-tint; muted, amber and red text are too weak there |
| page | #F7F6FD | #15141C | Page and dialog background |
| surface | #EAE8F6 | #23212D | Grouped rows, chips, quiet buttons and thin divider lines |
| surface-high | #E2DFF1 | #2D2A38 | Phone navigation bar and the borders of floating panels |
| track | #D9D5E6 | #413E55 | Unfilled part of a bar |
| text | #23222E | #F0EEF6 | Main text and ordinary expenses |
| text-muted | #5F5C6B | #B3AFC2 | Secondary text |
| status-warning | #8F5300 | #E5A13C | Spending faster than the month passes |
| status-over | #C62F2F | #FF7B72 | Budget used up or passed |
| savings | #075F58 | #78DCCB | Savings zone on normal backgrounds |
| savings-on-brand | #B4F5E8 | #B4F5E8 | Savings zone on the indigo panel |
| warning-on-brand | #FFE3B8 | #FFE3B8 | Used part of the savings on the indigo panel |

Components use token names, never color codes, so both themes share the same components. Each person chooses light, dark or system; system follows the device and is the default. Turquoise means savings and always comes with the word “Savings”. It is also proposed as a small logo accent.

### Look and layout

The style follows [Material 3 Expressive](https://m3.material.io/), in the project’s own colors. The pictures in [design/README.md](design/README.md) are the reference for every new screen; screens that are not drawn reuse the same parts.

- **Built with Tailwind as our own design system, not a ready-styled component library.** The parts live in `packages/ui`. No official, stable web library for this style was found in December 2026. The wavy bar and the shapes are drawn by us. A second check at the start of Phase 2 found only unofficial ones.
- **Type:** Roboto Flex, with large, slightly wide bold numbers. Amounts use digits of equal width.
- **Icons:** Material Symbols Rounded, as SVG files from one package for web and Android. Only the icons in use are shipped.
- **Shape:** 32–36 px corners on the month panel and dialogs, and 20 px on groups. Rows inside a group have 6 px corners and a 3 px gap. A chosen item becomes rounder, except in a segmented control: there, only the two ends of the group are round and the inner edges stay straight.
- **Touch targets** are at least 44 px high.
- **Motion:** colors and shapes change smoothly in 200 ms. With reduced motion, they change at once.
- **Few boxes.** On the web, only the month panel is a large colored area. Lists sit in grouped rows, on a phone and on the web. Tables sit directly on the page with thin lines.
- **The wavy bar** is used only for the month’s spending, and only its spent part is wavy: a thin line, 6–7 px, with a very low wave, 2 px up and down. The rest, including the savings part, is straight. Parts have square inner ends and a 1 px gap. The wave levels out before its end, so the next part continues at the same height. Budget bars are straight.
- **Small amounts stay visible.** Any part above zero is at least 6 px wide, so 10 euros of savings used still shows. The exact amount is always written below the bar.

| Part | Phone | Web |
| --- | --- | --- |
| Navigation | Floating bar at the bottom: Month, Expenses, Budgets, More and an add button inside the bar | Top bar: Month, Expenses, Budgets, Recurring, Report; “Add expense” on the right |
| People, categories, settings | Under More, with Recurring and Report. More opens a panel from the bottom, not a page | Under the profile icon |
| Switching homes | The name of the home above the page title, from the second home on. It opens a panel from the bottom | The name of the home at the start of the top bar. It opens a list under it |
| Month panel | Card at the top; tapping it opens the calculation and chart | Panel on the left, always showing the chart |
| Changing month | Month name switches the month panel to twelve months; in Expenses it opens a calendar with days | Same, plus arrows for one month back or forward |
| Adding and editing | Full screen | Dialog over the page |
| Choosing from a list | Panel from the bottom | Menu under the button |

The top bar has room for about seven items. If more are needed later, the last ones move under “More”. Between phone and laptop width, the web layout becomes one column. The phone layout is used below 768 px, and two columns from 1024 px.

Alert rules:

- **An ordinary expense is never red.** It uses the normal text color.
- **On track is indigo, the normal color of the app.** There is no green: only amber and red ask for attention.
- **Amber and red mean money status only.** They are never used for branding. Amber also marks savings that have been used.
- **Red appears when a category’s budget is used up or passed.** The text says “Used up” or gives the amount over.
- **Amber appears when spending runs well ahead of the calendar**, while some budget is left. Example: 70% of groceries used by mid-month shows “Spending too fast”. 85% used near the end of the month is on pace, so it stays indigo. Amber starts on day 8 of the budget month, which each household can change in Settings: from the start of the month, or after one, two or three weeks. Later days are not offered, because amber can no longer appear near the end of a month. So one large early purchase does not trigger it; red always appears at once.
- **Every budget bar has a small “today” mark.** It shows how much of the month has passed, so a bar that is past the mark is ahead of the calendar. The spending chart shows the same idea as a dotted line up to the total budget. Both need a budget, so they are absent without one.
- **A category without a budget has no status color.** There is no budget to compare with, so its bar is also indigo, has no “today” mark, and only compares categories.
- **Left and total spent are shown side by side**, so neither is hidden.
- **Every status also has words**, so it does not depend on color alone.

“Well ahead” means 15 percentage points, a starting value to adjust after a month of real use.

### Savings target

The target is optional and belongs to the whole household. It has a usual monthly amount, which can be changed for a single month. Named goals, such as a trip or a car, are not planned for the MVP.

“Left” stays income minus everything spent. The target only marks where savings begin:

- **Safe to spend** = income − fixed costs of the month − savings target − everyday spending. Fixed costs include those still due this month, so the start of the month does not look better than it is.
- **While there is money safe to spend**, the end of the progress bar and the top band of the spending chart are turquoise. A short line says how much is still safe to spend.
- **Once that is used up**, the part beyond that point turns amber in both places. The text says how much of the savings was used and how much is still kept. It is not red, because income still covers the spending.
- **If spending passes income**, all savings are used and “left” is negative, shown in red.
- **Without a target or without income for the month**, none of this appears.
- **If budgets and target do not fit**, the app says so when either is saved. They do not fit when the category budgets add up to more than income minus fixed costs minus the target. It is a notice and does not block saving.

Example, with a target of 500:

| Income | Fixed costs | Everyday | Left | Shown |
| --- | --- | --- | --- | --- |
| 3,000 | 1,250, all paid | 708 | 1,042 | 542 safe to spend |
| 3,000 | 1,150 paid, 100 still due | 0 | 1,850 | 1,250 safe to spend |
| 3,000 | 1,250, all paid | 1,400 | 350 | 150 of savings used, 350 still kept |

### Month screen without data

Budgets are optional, and a new month starts with no expenses. The screen always shows something useful:

| Situation | Shown instead |
| --- | --- |
| New household, nothing entered | The month panel asks for income; short steps offer fixed costs and a first expense, with budgets and the savings target marked optional |
| Expenses but no budgets | “Where it went”: the categories with the most spending, each with its amount, in the brand color, and a link to set budgets. The spending chart has no budget line |
| Budgets for some categories only | Those with a budget show their status; the others show the amount spent only |
| Some setup steps still open | “Still to set up”: only the open steps out of fixed costs, budgets and savings target |
| First days of a month | Last month’s budgets, carried forward and still unused, and “Coming up”: the fixed costs still due this month. It gives way to the latest expenses as they arrive |

How the parts share the screen:

- **Order:** categories or budgets, then “Still to set up”, then the latest expenses.
- **A setup step disappears** once it is done. Closing it hides it for the household; it stays available in Settings.
- **Latest expenses:** at most five, or three while a setup step is showing. “See all” opens the full list.
- **When every step is done or closed**, the section disappears and its space goes to the latest expenses.

## Local development and database changes

Daily development runs entirely on the laptop. The Cloudflare CLI starts the Worker with [a local D1 database](https://developers.cloudflare.com/d1/best-practices/local-development/) on the same SQLite engine as production, and keeps production data separate by default.

- **Run:** `cf dev` starts the API and web app. Cloudflare recommends `cf` over the older Wrangler CLI for new projects.
- **Inspect:** open the Local Explorer that cf dev provides to browse the local database.
- **Reset:** one script deletes the local database, applies all migrations and loads sample data.
- **Sign in:** a development-only login uses a sample user, so daily work does not depend on Google. It is excluded from the production build.

Every change to the data model follows the same path:

1. Edit the Drizzle schema.
2. Generate a migration, which is a numbered SQL file, and review it.
3. Apply it to the local database and run the tests.
4. Commit the schema and the migration together.
5. On deploy, apply the migration to production before the new code goes live.

Two rules protect real data: never edit a migration that has already run in production, and remove or rename a field in two releases (add the new one and copy the data, then drop the old one).

### Database connection

D1 has no connection URL or password. Cloudflare gives the Worker direct access through a binding named `DB`, so one connection file works both locally and in production.

```text
apps/web/
  cloudflare.config.ts   Declares the Worker, the DB binding and the names of all secrets
  vite.config.ts         React and Cloudflare plugins; serves web and API together
  .env                   Local secrets, never committed
apps/api/
  drizzle.config.ts      Schema location and migrations folder
  migrations/            Numbered SQL files, committed
  src/index.ts           Hono app, the Worker's entry point
  src/db/
    client.ts            The connection file: creates Drizzle from env.DB
    schema/              One file per table
    seed.ts              Invented sample data for local use
```

```ts
// src/db/client.ts
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export const createDb = (d1: D1Database) => drizzle(d1, { schema });
export type Db = ReturnType<typeof createDb>;
```

Each request calls `createDb(env.DB)` once. No other file opens the database.

### Environment variables and secrets

The GitHub repository is public, so no secret or real family data is ever committed.

| Name | Needed from | Local | Production |
| --- | --- | --- | --- |
| CLOUDFLARE_API_TOKEN | Phase 0 | Not needed; sign in with `cf auth login` | GitHub Actions secret, used only to deploy |
| CLOUDFLARE_ACCOUNT_ID | Phase 0 | Not needed | GitHub Actions secret |
| BETTER_AUTH_SECRET | Phase 3 | `apps/web/.env` | Worker secret |
| GOOGLE_CLIENT_ID | Phase 3 | `apps/web/.env` | Worker secret |
| GOOGLE_CLIENT_SECRET | Phase 3 | `apps/web/.env` | Worker secret |
| APP_URL | Phase 3 | `apps/web/.env` | Worker secret, because the repository is public and must not show the address |

- **Commit `.env.example`** with every name and no values.
- **Ignore** `.env*` (except `.env.example`), `.dev.vars*`, `.cloudflare/`, and all database files and backups.
- **Use different values** for local and production.
- **Check at startup** that every required value exists, and fail with a clear message naming the missing one.
- **Never put a secret in the web app.** Everything in its build is readable by users.
- **Scan for secrets** before each commit and in CI. A leaked secret is replaced at once; deleting the commit is not enough.
- **Deploy only from the main branch**, so pull requests from other people never receive secrets.

The D1 database ID may appear in the config. It is an identifier and gives no access without the API token.

### Errors, logs, limits and monitoring

These start in Phase 0, because every later request builds on them.

**Errors have one shape.** Every failed request answers with a fitting HTTP status and:

```json
{ "code": "category_not_found", "requestId": "a1b2c3" }
```

- The codes are listed once in `packages/schemas`, so the app knows all of them and has a text for each. One more exists only in `packages/api-client`, for when the API could not be reached: `no_connection`. `service_busy` comes from the API when a password cannot be hashed, and from `packages/api-client` when Cloudflare stopped the request.
- `field` names the wrong field of `invalid_input`. `details` is added only where the app needs more, such as the current entry for `edit_conflict`.
- An unexpected failure is always `internal_error`. The real cause goes to the log, never to the app.
- The app shows a plain sentence. For an unexpected error it also shows the request ID, which finds the log entry.

**Logs hold no personal data.** One line per request: request ID, method, route pattern such as `/api/expenses/:id`, status, duration, and the household and user ID. An error adds its cause.

- **Never in a log:** amounts, notes, names, email addresses, IP addresses, tokens, cookies or request contents. Check database errors for this too, because they can repeat the values.
- [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) keeps them for up to 7 days, with 0.5 GB a day on the free plan.
- **Turn off Cloudflare’s automatic request logs** (`invocation_logs`). They contain full addresses and headers. Our own line replaces them.
- **The secret of an invite link stands after a `#`,** so the browser never sends it as part of the address. The app sends it in the request body.

**Limits stop floods of requests.** Cloudflare’s [rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) counts over 10 or 60 seconds. Starting values:

| Requests | Counted by | Limit |
| --- | --- | --- |
| Signed in, from Phase 3 | User | 100 a minute |
| Not signed in | IP address | 30 a minute |
| Sign-in and opening an invite | IP address | 10 a minute |

- Above the limit the answer is status 429 with `too_many_requests`. The app waits and tries again; the offline queue keeps its entries.
- It counts separately in each Cloudflare location and is approximate. It protects against floods, not against every single extra request.
- Its documentation does not name the plans it is included in, although a published test ran it on the free plan. Confirm this in Phase 0. If it is refused, tell the owner before choosing something else.

**Monitoring uses Cloudflare’s own tools first:**

| Question | Where | Since |
| --- | --- | --- |
| How many requests, errors, and how much CPU time? | [Metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) of the Worker | Phase 0, nothing to set up |
| What went wrong, and how often? | [Issues](https://developers.cloudflare.com/workers/observability/issues/), which groups the same error; free while in beta | Phase 0; must be switched on in `cloudflare.config.ts` |
| Which request was it? | Workers Logs, by request ID | Phase 0 |
| Are we near the free limits? | Usage pages of Workers and D1 | Look once a month |
| Did the hourly job run? | Its own log line with the number of posted entries and failures; a failure is logged as an error, so it appears in Issues | Phase 7 |

**No separate monitoring tool in the MVP.** The family says so when a page breaks, and Cloudflare shows server errors. Three things stay uncovered until then: errors inside the browser, the whole site being unreachable, and alerts by email.

**Before the public release, Phase 17,** add a tool that covers these three, because strangers will not report problems. The suggestion is [Sentry](https://sentry.io/pricing/): in December 2026 its free plan had 5,000 errors a month, one user, email alerts, one uptime check and one check of a scheduled job. Compare again then. It follows the same rules as our logs: no amounts, notes, names or email addresses, no recording of screens, and data kept in the EU. The privacy policy names it.

Send source maps with each deploy so errors point to the real code, but do not serve them publicly.

### Backups

Backups start in Phase 0, before any real expense is entered.

- **Quick undo:** [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) restores the database to any minute of the last 7 days on the free plan, at no extra cost.
- **Own copy:** one command exports the production database to a dated SQL file. It uses Wrangler, because the newer cf CLI has no export command yet. Run it weekly and before every risky migration, and keep the file outside the repo.
- **Restore test:** load an export into a local database once in Phase 0 and again before Phase 11.

Automatic off-site backups follow in Phase 17.

## Translations

Translations live in the repo as one JSON file per language, shared by web and mobile. The MVP ships `en.json` only; `fa.json` or `de.json` can be added without code changes.

- **Library:** i18next, which works in React and React Native.
- **Location:** `packages/i18n/locales/`. If a file grows too large, split each language by area, such as `expenses` and `settings`.
- **Keys:** `page.component.element`, such as `sign_in.form.title` (owner, 2027-01-01). The rules are in `docs/coding-standards.md`, section "Text keys".
- **API errors:** the API returns codes such as `invite_ended`, never sentences. The app translates them.
- **Checks:** a missing key fails the type check or CI.
- **Right to left:** the MVP is in English, but every component is built so that a language such as Persian needs only its translations and the direction setting. The rules are in “Right to left” in [phase-02.md](phases/phase-02.md).

## Project name

The project’s code name is **squirrel**. In English, to “squirrel away” money means to save it little by little for later. That fits an app that keeps a family aware of its spending in a calm way, without fear.

- **Used for:** the repository (`squirrel`) and internal packages, such as `@squirrel/core` and `@squirrel/schemas`.
- **Not the final product name:** that is chosen before public release, after checking domains and app stores.
- **Easy to change:** the name users see is stored in one shared setting, never typed directly into screens. Renaming the product leaves the internal package names as they are.

## Risks and open questions

| Risk | Response |
| --- | --- |
| A request exceeds 10 ms CPU on the free plan | Measure sign-in and the report in Phases 3 and 10; do sums in SQL; use a Durable Object, as for passwords; move to Workers Paid if needed |
| Bun’s linter is new (version 1.5, December 18, 2026) and may have gaps | Try check, lint, fmt and test in Phase 0; if one fails, swap only that tool for ESLint, Prettier, tsc or Vitest |
| Google Play blocks a quick launch | New personal accounts need [12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465); recruit them during Phase 13 |
| Entry is still too much effort, so costs go missing | Test the quick-add form with both adults in Phase 5, before building reports |
| Public launch brings privacy duties for financial data in the EU | Get the privacy policy and data handling reviewed before Phase 17 |

Open questions:

- [ ] Should the logo use a small turquoise accent beside the indigo?
- [ ] What is the final product name and domain? The domain is needed in Phase 16 and the name in Phase 17.

## Appendix: tool notes

### What Bun does and does not replace

Bun is the default tool in every package. Another tool stays only where the code runs on a platform other than Bun, or where Bun has no equivalent yet. The plan needs [Bun 1.5](https://bun.com/blog/bun-v1.5) or later.

Bun covers these jobs in all packages:

| Job | Bun command | Replaces |
| --- | --- | --- |
| Install and workspaces | `bun install` | npm, Yarn, pnpm |
| Run scripts and TypeScript files | `bun run` | ts-node, tsx, nodemon, and Node for our own scripts |
| Type check | `bun check` | tsc |
| Lint | `bun lint` | ESLint |
| Format | `bun fmt` | Prettier |
| Test packages, web logic and the API | `bun test` | Jest, Vitest |

`bun compile` is not used, because nothing in this project ships as a standalone program.

What each package needs beside Bun:

| Package | Beside Bun | Reason |
| --- | --- | --- |
| `packages/*` | Nothing | Plain TypeScript, so Bun handles everything |
| `apps/web` | Vite | Cloudflare's dev server, build and type generation run through its Vite plugin |
| `apps/api` | Cloudflare CLI and test server, Node LTS | The API runs in the Workers runtime, not in Bun. The Cloudflare CLI itself needs Node |
| `apps/mobile` | Node LTS, Expo, Metro | The app runs on the phone, and Expo’s tools still need Node for some commands |
| Editor | TypeScript package | Bun has no language server, so error underlines in the editor come from TypeScript |

These extras come from Cloudflare, Expo and the editor, not from choosing Bun. With pnpm the same extras would be needed, plus tsc, ESLint, Prettier and a test runner for the other packages.

Working rules:

- Pin the exact Bun version in the repo, CI and Expo builds.
- Install Node LTS from Phase 0, because the Cloudflare CLI needs it.
- Name package scripts differently from Bun’s commands. A script called `lint` or `check` runs instead of the built-in one.
- Bun does not run packages’ install scripts by default; allow the ones that need it in `trustedDependencies`.

### Tools considered and not used

Fly.io was considered and not chosen. Its Free plan includes $5 of usage a month but requires a card, and moves to paid usage when the credit runs out. It remains an option for a separate Go service.

Tolgee is not needed for the MVP. Its [free cloud plan](https://tolgee.io/pricing) covers 30,000 words and 3 seats, so it can later sync these same files if editing JSON becomes slow. Self-hosting it would add a server to maintain.

React Aria, Base UI and Headless UI were compared with Radix in December 2026. React Aria includes calendars and would also work, but is larger. Radix was chosen for its size and its large community, together with React DayPicker for the calendars.

Lucide was compared for icons. It has ready components for React and React Native, but no filled icons and a different look. react-icons is for the web only and has Google’s older icons. Material Symbols was chosen because it matches the designs; it needs a small one-time setup in each app.

React Hook Form would also work. TanStack Form was chosen because one form setup can hold all our own fields, with checked field names.

## Sources

Limits and prices were checked in late December 2026; check them again before launch.

- [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [Cloudflare D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- [Cloudflare D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/), [Issues](https://developers.cloudflare.com/workers/observability/issues/), [metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) and [rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Sentry pricing](https://sentry.io/pricing/)
- [Better Auth email code plugin](https://better-auth.com/docs/plugins/email-otp)
- [Resend pricing](https://resend.com/pricing) and [domain requirement](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)
- [Expo pricing](https://expo.dev/pricing)
- [Google Play registration](https://support.google.com/googleplay/android-developer/answer/6112435) and [testing requirement](https://support.google.com/googleplay/android-developer/answer/14151465)

* [Cloudflare D1 local development](https://developers.cloudflare.com/d1/best-practices/local-development/)
* [Better Auth core tables](https://better-auth.com/docs/concepts/database)
* [Tolgee pricing](https://tolgee.io/pricing)
* Fly.io: plan selection screen, viewed December 2026

- [Bun 1.5 release notes](https://bun.com/blog/bun-v1.5)
- [Expo guide to using Bun](https://docs.expo.dev/guides/using-bun/)
- [Cloudflare test server](https://developers.cloudflare.com/workers/testing/test-server/) and [D1 export](https://developers.cloudflare.com/d1/best-practices/import-export-data/)

* [Cloudflare D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
* [Better Auth with Expo](https://better-auth.com/docs/integrations/expo)

- [Cloudflare project configuration](https://developers.cloudflare.com/cf/projects/cloudflare-config/) and [local secrets files](https://developers.cloudflare.com/cf/projects/)
