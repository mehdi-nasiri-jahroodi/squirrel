# Phase 3: Sign-in and household

**Status:** in progress. Approved by the owner on 2026-12-31.

## Progress

Last updated: 2027-01-01.

- **Done:** step 1, tables and household check. Step 2, sign-in in the API, online since 2027-01-01; signing in with Google works on the laptop and on the public address. Step 3, household setup in the API and `packages/api-client`. Step 4, the sign-in and register pages. Step 5, the setup and home pages.
- **Step 6, in progress:** the password trial is done, and passwords stay, hashed in a Durable Object. See "The password trial". `system_checks` is gone, and a new backup passes the restore check.
- **Remains:** the computing time of a Google sign-in, and the four screens on a real phone.
- **Moved:** `HealthPage` and `useHealth` are already gone since step 4.

**Goal:** a person registers with Google or with email and password, sets up their home once, and from then on every request can see and change only that home.

This is the first phase with real data. Every later feature stands on its household check, so that part gets the most tests.

**Read first:** `AGENTS.md`, `docs/coding-standards.md`, and in `docs/plan.md` the sections "Data model" up to "Dates and time zones", the tables `user`, `household`, `member` and `category` under "Every field", "Environment variables and secrets", and "Errors, logs, limits and monitoring".

**Needs:** Phase 2 complete and merged. This plan is based on the code of 2026-12-31, including step 6 of Phase 2, which was not committed yet. If its review changes the form setup or the page frame, check this file again.

**Design:** "Sign in" and "Household setup" in `docs/design/README.md`, "Later drawings". The owner has not reviewed these pictures, and the register page and the email fields are not drawn at all. Show the first built version before finishing.

## Decisions

Made by the owner on 2026-12-31.

| Question | Decision | Why |
| --- | --- | --- |
| Who can register? | Everyone who has the link to the app | The owner wants to share it freely. There is no list of allowed people. See "Open to everyone" |
| Ways to sign in | Google, and email with password | The plan had only Google until Phase 16, because checking a password takes more computing time than the free plan allows. The owner wants to try it now and see what happens. See "The password trial" |
| Router | TanStack Router, with the routes written in code | Same family as Query and Form. It adds about 25 KB compressed, without a generated file or another Vite plugin |
| Page after setup | A simple "Our home" page: members, categories, sign out | Month and Expenses do not exist yet. The navigation bars come in Phase 5, with the first page they can lead to |
| Currency chosen in advance | Suggested from the time zone of the device, empty if we do not support the currency of that place | Right for most people. Changed by the owner on 2027-01-01; before, the person had to choose. The form says that it cannot be changed after the first entry |
| The app's address | `APP_URL` is a Worker secret | As a plain setting it would stand in the public repository |
| How long a sign-in lasts | 30 days after the last use | The usual 7 days would sign out someone who enters costs only now and then |

## What this phase delivers

1. **Tables.** Four for signing in, and `household`, `member` and `category`.
2. **Register, sign in and sign out,** with Google or with email and password.
3. **A sign-in for development** without typing anything, which is not in the live build.
4. **The household check:** one shared place that every later route uses.
5. **Household setup:** name, currency, time zone, members, and the 14 starting categories.
6. **`packages/api-client`:** the typed client and the first hooks.
7. **Pages with addresses:** sign in, register, setup and home.
8. **Limits and logs** for signed-in people.

## Not in this phase

Confirming an email address, resetting or changing a password, joining Google and a password in one login, invites, editing the household, members or categories after setup, the 40 suggested categories, personal settings, account deletion, the navigation bars, the logo, and any expense. `user_settings` is created in Phase 11, `invite` in Phase 4 and `first_warning_day` in Phase 9.

## Steps

Each step is one pull request.

| Step | Contains | The owner checks |
| --- | --- | --- |
| 1. Tables and household check | Schema, migration, sample data, shared check, error codes | The tests that one household cannot reach another |
| 2. Sign-in in the API | Better Auth, development sign-in, secrets, limits, log line | Registering both ways on the laptop, through the API |
| 3. Setup in the API | `GET /api/me`, `POST /api/household`, starting categories, `packages/api-client` | One request from start to end |
| 4. Sign-in and register pages | Router, both pages, error texts | Both pages on phone and web, light and dark |
| 5. Setup and home pages | Setup form, members, "Our home", loading and error states | The whole way from registering to the home |
| 6. Live | Real sign-in, the password trial, cleaning up | The measured times, and whether passwords stay |

**Before step 2 is merged, the secrets must be set in Cloudflare.** A deploy with a missing secret is refused. After a change in the dashboard, `cf deploy` also compares all settings and stops at a conflict. The name of the database was one, so it is no longer in `cloudflare.config.ts`. Setting secrets through the API instead would always stop the deploy. The merge would then leave the old version online, with the new tables already created.

## How it is built

### Signing in

- **Better Auth runs inside our API** at `/api/auth/*`, with its Drizzle adapter. It is created once for each request, like the database connection. Import it from `better-auth/minimal`, which is smaller.
- **Only five of its addresses are open:** `register`, `sign-in`, `google` to start, `callback/google` for the way back, and `sign-out`. They are our own routes, which call Better Auth from `auth.service.ts`. Everything else, such as changing a user, answers `not_found`. A failure there gets our error shape too.
- **The web app does not use Better Auth's own client.** It needs only four calls, which go into `packages/api-client`.
- **Settings:**

| Setting | Value | Why |
| --- | --- | --- |
| `prompt` | `select_account` | A shared laptop always asks which account |
| `disableIdTokenSignIn` | on | Leaves one way to sign in |
| `emailAndPassword` | on, password of 10 to 128 characters | Length protects more than rules about symbols |
| Password hashing | unchanged (scrypt) | Never make it weaker to save time |
| `onAPIError.errorURL` | `/sign-in` | Otherwise some failures show Better Auth's own page |
| `onAPIError.throw` | on | Otherwise it prints database errors itself, with the values of the query |
| `session.expiresIn` | 30 days | Renewed once a day while the app is used |
| `rateLimit` | off | We use Cloudflare's limit |
| `advanced.ipAddress.disableIpTracking` | on | No IP address is stored |
| `advanced.useSecureCookies` | on when `APP_URL` starts with `https` | |
| `logger` | off, or only the code of an error | Its messages can hold email addresses |

- **Store less than Better Auth does by default.** It saves Google's access and ID tokens, the browser name and the picture. We need none of them, and the ID token repeats the name and email. Database hooks empty these fields. The register request passes on only name, email and password, because Better Auth would also accept a picture address.
- **Renew the cookie too.** `auth.api.getSession` renews the session in the database, but the new cookie reaches the browser only if we ask for its headers (`returnHeaders: true`) and pass on `Set-Cookie`. Without this, everyone is signed out after 30 days even if they use the app daily.

### Email and password

- **Registering signs the person in at once.** There is no confirmation email: sending email to other people needs a domain of our own, which comes in Phase 16.
- **So an email address is not proven.** Never use it to decide what someone may see. Access depends only on the member row.
- **A forgotten password cannot be reset** before Phase 16. The register page says so, asks for the password twice, and lets the person show it. Until then the owner of the app can only help by hand.
- **One email address has one way in.** Better Auth refuses to join the two, which is right as long as addresses are not proven. Otherwise someone could register with another person's address and later share their login.

| Someone has | and tries | Result |
| --- | --- | --- |
| A password login | Google with the same address | `account_not_linked`: "This email already has a password. Sign in with it." |
| A Google login | To register with the same address | `email_taken`: "This email already has a login. Sign in instead, or use Google." |

- **A weakness that remains until Phase 16:** someone can register with an address that is not theirs. The real person then cannot use Google with it. No data is exposed.
- **A wrong password and an unknown address give the same answer,** `wrong_credentials`.

### The password trial

The free plan allows 10 ms of computing time for each request, with some tolerance for rare ones. Hashing one password took about 35 to 45 ms on the laptop. Published tests on Cloudflare measured 70 to 260 ms: the first ten or so sign-ins worked, then some of those that followed quickly were stopped.

**What was expected:** a family signs in rarely, so it would mostly work. The trial showed otherwise: once Cloudflare starts to stop requests, even one a minute fails. Only registering and signing in were affected, not using the app afterwards.

- **When Cloudflare stops a request,** it answers 503 with its own text and not in our error shape. The API client turns every such answer into `service_busy`: "Signing in is busy right now. Try again in a minute, or use Google." What was typed stays. The API sends the same code itself when the Durable Object below fails.
- **Stopped while registering,** either the login exists and signing in works, or only the person was saved. `deleteUnfinishedUsers` removes such a person when someone tries again after a minute, with a password or with Google.
- **Measure in step 6,** on the public address with invented logins that are deleted afterwards: 5 registrations and 20 sign-ins, one every 10 seconds, then 20 sign-ins, one every 60 seconds. Write the computing time and the number of failures here.

**Result on 2027-01-01,** one caller, from one place:

| Request | Sent | Failed | Computing time in ms: lowest, median, highest |
| --- | --- | --- | --- |
| Register | 5 | 0 | 74, 80, 101 |
| Sign in, one every 10 seconds | 20 | 0 | 68, 89, 95 |
| Sign in, one every 60 seconds | 20 | 17 | 80, 95, 97 for the 3 that worked |
| `GET /api/me` without a home | 5 | 0 | 3, 5, 5 |
| `GET /api/me` with a home | 20 | 0 | 3, 4, 7 |
| `POST /api/household` | 5 | 0 | 5, 8, 11 |
| Sign out | 5 | 0 | 4, 7, 9 |

- **The first 28 password requests worked, then every one was stopped** (error 1102, `exceededCpu`), most of them after exactly 10 ms. Three more registrations about a minute after the trial were stopped too. When it recovers is not known.
- **Everything else kept working** during that time.
- `/api/me` stays below 8 ms, so the session needs no query of our own.
- **Not measured yet:** signing in with Google.

**Decided by the owner on 2027-01-01:** passwords stay. They are hashed in a Durable Object, a part of our own Worker that Cloudflare runs separately, with its own limit of 30 seconds of computing time for each request. It is in the free plan.

| Tried in a separate Worker on 2027-01-01 | Sent | Failed | Computing time in ms: lowest, median, highest |
| --- | --- | --- | --- |
| In the Durable Object, 60 every 10 seconds and 20 every 60 seconds | 80 | 0 | 70, 115, 189 |
| In the request that asks for it | 80 | 0 | 0, 0, 1 |

- **The trial differed from what was built:** it used five objects, called `node:crypto` directly with the numbers of Better Auth, and only made hashes, without checking a password. So it was repeated on the public address.
- **How:** `password-hasher.ts` calls Better Auth's own functions, so the hash is unchanged. `index.ts` passes the object on to the API, and `auth.ts` uses it. It stores and logs nothing.
- **One object for all passwords** (owner, 2027-01-01). It works through them one after another, about nine a second by calculation. It cannot use up the free daily time, even if it never rests. The price: requests from about 50 addresses at once could slow down signing in with a password for everyone. Google and people who are signed in are not affected.
- **It runs in the EU,** like the database (owner, 2027-01-01). The API itself still runs near the user and sees the password for a moment.
- **If it fails,** the answer is `service_busy`, and the log names `PasswordHashingError` without the real error, which could repeat the password.
- **Not chosen:** Google alone, because people need a second way; hashing in the browser, because we would maintain our own security code; Workers Paid, because it costs money. Passkeys come in Phase 16.

**Repeated on the public address on 2027-01-01,** with the Durable Object online. Nothing failed:

| Request | Sent | Failed | Computing time of the request in ms: lowest, median, highest |
| --- | --- | --- | --- |
| Register | 5 | 0 | 5, 6, 10 |
| Sign in, one every 10 seconds | 40 | 0 | 3, 4, 9 |
| Sign in, 8 at the same moment | 8 | 0 | 2, 3, 8 |
| In the Durable Object, for all of these | 53 | 0 | 87, 104, 135 |

- The very first registration after the deploy took 16 ms, more than the limit, and still worked.
- Of 8 people at the same moment, the last one waited about 1.1 seconds. Alone, a sign-in takes about 0.3 seconds.

### Open to everyone

- Each new person gets their own empty home and sees nothing of another. The household check carries all of this.
- **All homes share the free limits** of Cloudflare: 100,000 requests a day and the database limits. When they are used up, the app stops for everyone until the next day. Nothing is billed.
- **Deleting an account** comes in Phase 17. Until then the owner deletes it by hand when someone asks. The plan wanted this and the privacy policy before strangers sign up, so share the link only with people you know until then.

### Development sign-in

- `POST /api/dev/sign-in` signs in as a sample person: one with a home, one from a second home, and one without a home, to see the setup.
- It exists beside the normal ways, so a test of a screen needs no password hashing.
- It stands behind `import.meta.env.DEV`, so the build leaves it out. A test proves that the built Worker answers 404.
- It loads Better Auth's `testUtils` plugin only there. The live setup never contains it.
- The sign-in page has no buttons for it (owner, 2027-01-01). Call the address from the browser console or a test.

### The household check

One request passes these stations, in `apps/api/src/shared/`:

1. **Who is it?** `readSession` finds the signed-in person and their member row. A false cookie is refused by its signature, before the database is asked.
2. **Limit.** See "Limits and logs".
3. **`requireUser`** answers 401 `not_signed_in`. Used by `/api/me` and creating a household.
4. **`requireHousehold`** answers 403 `no_household` when setup is missing. Every other route uses it.
5. The route passes `householdId` from the session to the service. No address and no request body contains a household ID.

**IDs sent by the app** are checked twice:

- **In code:** `findOwnMember` and `findOwnCategory` take the household ID and the ID that was sent. If the row belongs to another home, they answer `member_not_found` or `category_not_found`, the same as for an ID that does not exist. So nobody learns that it exists elsewhere.
- **In the database:** `member` and `category` have a unique key on `household_id` and `id` together. Later tables, such as `expense`, refer to both columns. Then the database itself refuses a row that mixes two homes, even if a developer forgets the check.

No route of this phase receives a category or member ID yet. The tests therefore use a trial route, as `app.test.ts` already does, and a trial table for the database rule. Phases 4 and 5 use the same functions.

### Tables

- Names are singular, as in the plan. `household`, `member` and `category` have `created_at`, `updated_at` and `version`.
- `household.month_start_day` exists from now on with the value 1. Its setting comes in Phase 11.
- `member.user_id` is unique, so one login has one home, and two taps on "Create home" cannot make two.
- `category` has a unique key on `household_id` and `default_key`.
- IDs of our own tables come from `crypto.randomUUID()`.
- **`system_checks` leaves in two releases.** Step 1 lets the health address read `household` instead. Step 6 drops the table. Dropping it at once would break the running version for a moment.

### Setting up the household

`GET /api/me` is the first request of the app and decides the page. It answers with the person's ID, name and their household, or `null`. The household holds its name, currency, time zone, members and categories.

`POST /api/household` takes the name, currency, time zone, own display name, and the other members with name and type.

- **All rows are saved in one batch,** so a failure saves nothing: the household, the owner, the other members, and the 14 categories.
- **One insert for each row, not one for all.** D1 allows 100 values in one statement, and 14 categories need more. A batch counts as one query, so this costs nothing.
- The signed-in person becomes `adult` and `owner`. The others have no login and no role.
- A second try answers `household_exists`. The app then simply loads `/api/me` again. This also covers an answer that was lost on the way.
- **Limits:** name of the home 1 to 40 characters, a member 1 to 30, at most 20 members. Spaces at both ends are removed. Two members may have the same name.
- **Time zone:** the server checks that it knows the name. An offset such as `+01:00` is refused, because it does not follow summer time. Do not compare with a fixed list: browsers and servers use different names for some places.

### Categories

- The 14 keys and their order are one list in `packages/schemas`, such as `groceries` and `dining_out`. The order is the one in "Starting categories" in the plan, with Other last.
- Names stand in `en.json` under `category`, icons in one map in `apps/web/src/shared/`. A missing name or icon fails the type check.
- A row stores only its `default_key`. `name` and `icon` stay empty until someone changes them in Phase 11.
- Eight icons are new in the icon list: `bolt`, `favorite`, `directions_bus`, `shield`, `pets`, `subscriptions`, `redeem`, `child_care`.

### Screens

| Address | Shows | When |
| --- | --- | --- |
| `/sign-in` | Sign in | Not signed in |
| `/register` | Register | Not signed in |
| `/setup` | Household setup | Signed in, no home yet |
| `/` | Our home | Signed in, with a home |

Opening an address that does not fit leads to the one that does. An unknown address shows a short "not found" page. The kitchen sink keeps its address and stays outside the live build.

**Sign in**

- Built from `SplitLayout` with `full_screen`; the sample is in `apps/web/src/dev/layout/sample-page.tsx`.
- **Before the brand is verified by Google** (Phase 17), compare font, fill and border with its guidelines; they differ on purpose now.
- The button is our outlined `Button` with Google's official colored "G" as an image file. It is the only picture that does not come from `Icon`, because Google forbids changing its colors.
- Below it, after the word "or": email, password, and "Sign in". At the end: "New here? Create an account".
- The space for the logo stays empty. On a phone, the colored panel is smaller than in the picture, so the form fits an iPhone without scrolling (owner, 2027-01-01).
- After a failed sign-in, Google or Better Auth sends the person back with a code in the address. Two get their own text: `account_not_linked`, as above, and `access_denied` ("Sign-in was cancelled."). All others say that it did not work and to try again. The code is removed from the address afterwards. Its text is never shown, because anyone can write it into a link.

**Register**

- The same layout as the sign-in page, with "Continue with Google" first. On a phone, the panel is lower still. Once the logo exists, it stands at the start of the headline there (owner, 2027-01-01). Google needs no more fields: the name and email come from there.
- Fields: **name**, **email**, **password**, **repeat password**. The button says "Create account". At the end: "Already have an account? Sign in".
- Name is what the setup page suggests as the own display name. Everything about the home, such as its name, currency and members, is asked on the next page, because Google users need it too.
- `TextField` gets a kind: text, email or password. A password has a button to show it. This is an extension of the base component, with its states in the kitchen sink and two new icons, `visibility` and `visibility_off`.
- The right `autoComplete` values let a password manager save and fill in: `email`, `new-password`, `current-password`.
- New form messages: `password_too_short` and `passwords_differ`. "Email already has a login" appears at the email field.

**Household setup**

- One form with `useAppForm`, `ListGroup`, `FormTextField` and `FormSelect`. "Create home" can always be pressed and shows what is missing, like every form.
- **Name** starts as "Our home".
- **Currency** shows the name and code, such as "Euro, EUR". The names come from the browser, through one new function in `packages/i18n`. It starts with the one of the device's time zone, from our own list in `suggest-currency.ts`. Choosing another time zone does not change it.
- **Time zone** starts with the one of the device. The list has about 445 entries, shown as "Berlin, Central European Time" and sorted by city. On the web, typing jumps to a city. On a phone, the sheet opens at the chosen entry; this is a small extension of `Select`. Test the speed of the long list on a real phone.
- **Own row:** the first word of the person's name, with "You, owner". Tapping it changes the name.
- **Other members:** the cross removes one. "Add a person or pet" opens a small form with name and type: adult, child or pet. It is a dialog on the web and a sheet on a phone.
- A person who came with the wrong account can sign out here.

**Our home** is temporary: name, members, categories, and "Sign out". Phase 5 replaces it with Expenses. `HealthPage` and `useHealth` are deleted; the health address stays.

**Loading and errors**

- The first loading shows `Skeleton`, a failure `ErrorState`.
- **The open point from Phase 2, decided:** once a load has failed, `ErrorState` stays until data arrives, with `isRetrying` while it tries again. TanStack Query sets the status back to pending on a retry, so the hook also looks at `errorUpdateCount`. "Try again" then keeps its focus.
- `not_signed_in` in any answer clears the loaded data and leads to `/sign-in`. Signing out clears it too, so the next person on the device sees nothing. `createQueryClient` in `packages/api-client` does this for every request.
- **Two tabs:** `/api/me` is asked again whenever a tab gets the focus. It holds the ID of the person, and if that changed, everything else loaded is removed. A tab that never lost the focus can still show the person before. Phase 5 decides whether saving must then be refused.
- **`useMe` answers `null` when nobody is signed in,** and not an error. Asking again in the background then never replaces the sign-in page while someone types.

### API client

- `packages/api-client` holds the typed Hono client, `useMe`, `useCreateHousehold`, `useRegister`, `useSignIn`, `useSignOut`, the start of the Google sign-in, and one error class with `code` and `requestId`.
- It imports only the type of the API, never its code. For this, `apps/api` offers the type of its routes, and its files import `D1Database` and `RateLimit` by name instead of using them as global types. Otherwise the type check of the package fails.
- Input is checked with Hono's own `validator` and our Zod schemas in one shared function, `readBody`. No package is needed. Wrong input answers 400 `invalid_input` with the name of the field, never its value.

### Limits and logs

| Requests | Counted by | Limit a minute |
| --- | --- | --- |
| `/api/auth/*` | IP address | 10 |
| Signed in | User ID | 100 |
| Everything else | IP address | 30 |

- An IPv6 address is counted by its first four groups, because one connection has a whole block of addresses.
- A Google sign-in that fails for a reason we do not expect still leads to the sign-in page, and is logged as an error.
- One Google sign-in is two requests, so five a minute fit from one home. The same limit slows down guessing a password.
- The log line gets the user ID and household ID. Names and email addresses never appear, also not in errors of Better Auth. The way back from Google has a secret code in its address, so only the route pattern is logged, as now.
- **Requests from other websites:** the cookie is not sent with them (`SameSite=Lax`). In addition, `request-origin.ts` refuses every change whose `Origin` is not `APP_URL`, with 403 `wrong_origin`. Hono's own `csrf` check was not used, because it skips JSON.

### Error codes

New in `packages/schemas`, each with a text in `en.json`:

| Code | Status |
| --- | --- |
| `invalid_input` | 400 |
| `not_signed_in`, `wrong_credentials` | 401 |
| `no_household`, `wrong_origin` | 403 |
| `member_not_found`, `category_not_found` | 404 |
| `household_exists`, `email_taken` | 409 |
| `service_busy` | 503. Also used by `packages/api-client` when Cloudflare stops a request |
| `no_connection` | Only in `packages/api-client`, because the API itself never sends it |

Services throw one shared `AppError` with a code. `error-answers.ts` turns it into the answer. The request log treats it as a normal answer, so an expected refusal does not appear in Cloudflare's Issues.

## New packages

All are free and open source.

| Package | Used in | For |
| --- | --- | --- |
| `better-auth`, `@better-auth/drizzle-adapter` | `apps/api` | Sign-in and sessions |
| `@tanstack/react-router` | `apps/web` | Pages with addresses |

`packages/api-client` uses `hono`, `@tanstack/react-query` and `react`, which the project already has.

## What was tried

On 2026-12-31, in a copy outside the repository, with the versions installed then, Better Auth 1.7.32 and TanStack Router 1.172.1:

| Question | Result |
| --- | --- |
| Does Better Auth work in our Worker with D1? | Yes. The Worker is about 230 KB compressed for its main file |
| Does the full Google round work? | Yes, with an invented Google: new person, returning person, cancelled, and wrong state |
| How do email and password behave? | Registering, signing in, a wrong password, a short one and a taken address all answer as described above |
| Can Google and a password share one address? | No, both directions are refused |
| How long does hashing take? | About 35 to 45 ms on the laptop, for registering and for signing in |
| Does the router keep `history.state.overlayDepth`? | Yes. All tests for overlays, forms and the page frame passed with the router around the kitchen sink |
| Is the development sign-in left out of the build? | Yes. The built Worker answers 404, the development server answers |
| Can a test sign in without Google? | Yes, with `testUtils` and the test server's own database |
| Does the database refuse a mix of two homes? | Yes, with the key on two columns |
| Does a failed batch save nothing? | Yes |
| Does the typed client work from its own package? | Yes, after the change to the two type imports |

**Not tried:** real Google accounts, a deploy with secrets, and the computing time on Cloudflare.

**Computing time of the other requests** matters too. A published test measured 13 to 73 ms for the two requests of a Google sign-in, which still worked because they are rare. It also measured about 7 ms for ordinary signed-in requests in another app. Those happen all the time, so they matter more. If ours stay above 8 ms in step 6, first read the session with one query of our own instead of through Better Auth, then measure again. Workers Paid would be the last choice and needs the owner's cost approval.

## Tests

- **API tests** run the built Worker, as now. Every test server now needs invented values for the secrets, so they move into one shared helper with "sign in as". `health.test.ts`, `request-limit.test.ts` and `health-page.test.ts` use it too.
- **The Google round** is tested with an invented Google, so no test needs the internet.
- **Browser tests:** register, set up a home, reload, sign out; the setup with only the keyboard; axe in light, dark and right to left for the four pages. `health-page.test.ts` becomes a test of the sign-in page.

## The owner's part

**Before step 2:**

- [x] In Google Cloud, create a project and set up the "Google Auth Platform": audience "External", publishing status "Testing". Add no scopes beyond name and email. This is free and needs no payment method.
- [x] Create two clients of type "Web application", one for each redirect address:
  - Laptop: `http://localhost:5173/api/auth/callback/google`
  - Live: the public address followed by `/api/auth/callback/google`
- [x] Put the laptop values into `apps/web/.env`, using the names in `.env.example`.
- [x] In the Cloudflare dashboard, under the Worker's "Variables and Secrets", add as type "Secret": `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `APP_URL`. `openssl rand -base64 32` makes the first one; use another one on the laptop. Never paste a value into a chat.

**Later:**

- [x] Run `bun run db:backup` before the first merge with a migration, and before dropping `system_checks`.
- [ ] Look at the four screens on a real phone.
- [x] Decide about passwords after the trial, before sharing the link widely.
- [ ] Sign in on the public address and set up the real home.

Google shows the address of the app instead of its name until the brand is verified. That needs a domain of our own, so it belongs to Phases 16 and 17. Google also asks for separate projects for testing and live use once the app is public.

## Done when

**Access**

- [x] With two households, a test proves that `/api/me` shows only one's own home.
- [x] A test proves that a member or category of another home is refused exactly like one that does not exist.
- [x] A test proves that the database refuses a row that combines two homes.
- [x] A household ID in the request body changes nothing.
- [x] Without a session, every address except health and sign-in answers `not_signed_in` or `not_found`.

**Signing in**

- [ ] Registering and signing in work both ways, with Google and with a password, on the laptop and on the public address. So does signing out.
- [ ] A person nobody has added before can register with only the link, and gets an own, empty home.
- [x] Tests cover a wrong password, an unknown address, a taken address, and Google with an address that has a password.
- [x] A request that Cloudflare stops shows the "busy" text and keeps what was typed. Tested with an invented 503.
- [x] The password trial is done, its numbers are written here, and the owner has decided.
- [x] After signing out, the old cookie no longer works.
- [x] A session that is renewed also sends a new cookie.
- [x] The database holds no Google token, IP address, browser name or picture.
- [x] The built Worker has no development sign-in.
- [x] A test proves that no log line contains a name, an email address, a password, a cookie or Google's code.

**Setup**

- [x] A new person sets up a home and finds the 14 categories in the right order.
- [x] Two setup requests at the same moment create one home.
- [x] A failure in the middle of the setup leaves no rows behind.
- [x] Wrong input is refused: unknown currency, unknown time zone, empty name, 21 members.

**Screens and operation**

- [x] The four pages work in light, dark and right to left, with a keyboard, and without a mistake found by axe.
- [x] The back button still closes only the newest overlay, with the router in place.
- [x] The 11th sign-in request within a minute from one address is refused.
- [ ] The computing time of signing in, `/api/me` and creating a home is read in Cloudflare and written here.
- [x] The compressed size of the live page is written here: about 237 KB JavaScript and 9 KB CSS on 2027-01-01. Before this phase: about 116 KB JavaScript.
- [x] `system_checks` is gone, and a new backup passes the restore check.

## Changes to other documents

To be made during the phase, after the owner's yes to this file:

| Document | Change |
| --- | --- |
| `docs/plan.md` | The router in "Stack" |
| `AGENTS.md` | TanStack Router and `apps/web` pages in "Stack" |
| `docs/phases/phase-02.md` | `ListRow` becomes a link in Phase 5, because no row of Phase 3 leads to another page |
| `docs/phases/phase-04.md` | An invited person can also register with a password. The invite must survive registering |
| `docs/phases/phase-16.md` | Confirming addresses, resetting passwords, and joining Google with a password, once email can be sent |
| `docs/phases/phase-17.md` | Registration is open since Phase 3, so account deletion and the privacy policy may be needed earlier |
| `docs/design/README.md` | The register page and the email fields, after the owner's look |
| `docs/agent-notes.md` | Remove the note about `useHealth` |
