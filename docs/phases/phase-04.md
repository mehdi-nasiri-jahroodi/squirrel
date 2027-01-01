# Phase 4: Several homes and invites

**Status:** in progress. Approved by the owner on 2027-01-01.

## Progress

Last updated: 2027-01-01.

- **Done:** step 1, several homes in the API. Step 2, switching homes. Step 3, invites and people in the API. Step 4, the People page. Step 5, the page for the invited person.
- **Remains:** step 6, with the owner: a real invite between two phones, and the computing times.
- **Started before Phase 3 was complete,** with the owner's yes. What is open there needs real accounts and a phone, and changes no code here.
- **Each step is a pull request on top of the one before,** and they are merged in that order.

**Goal:** the owner of a home invites other adults with a link. One login can belong to several homes, as owner or as editor, and switches between them.

This phase changes the household check, on which every later feature stands. So that part comes first and gets the most tests.

**Read first:** `AGENTS.md`, `docs/coding-standards.md`, `docs/phases/phase-03.md` from "The household check" to "API client", and in `docs/plan.md` the sections "Data model" up to "Dates and time zones" and "Errors, logs, limits and monitoring".

**Needs:** Phase 3 complete. This plan is based on the code of `main` on 2027-01-01, after pull request 22.

**Design:** "Homes and invites, Phase 4" in `docs/design/README.md`. Show the first built version before finishing.

## Decisions

Made by the owner on 2027-01-01.

| Question | Decision | Why |
| --- | --- | --- |
| People with and without a login | One list. Each person is owner, editor, or has no login | Otherwise Sam would be in the home twice: once to sign in and once to pay for things |
| What connects a login to a person | The permanent ID of the member, never the name | Anyone can be renamed without losing anything |
| Who can be invited | An adult already in the list, or someone new. A new one is added to the list in the same step | Nobody has to be added first |
| Homes for one login | Several, as owner, as editor, or both | Changing this after expenses exist would be much harder |
| A lost link | Create a new one; the old one stops working. The link is never shown again | Only its hash is stored, so a stolen database or backup holds no usable link |
| The word on screens | "People" instead of "Members". Code keeps `member` | "Member" sounds like someone who has already joined |
| Removing someone's access | Part of this phase, for the owner | A link can reach the wrong person. Without this, they would keep access until Phase 11 |
| Who invites | Only the owner | As in `docs/plan.md`. The API checks it, not only the screen |
| Number of homes | At most 10 owned by one login. Requests at the same moment can pass the check together | Registration is open, and each new home writes at least 16 rows. It only has to stop floods |

## What this phase delivers

1. **Several homes for one login,** and a household check that works with them.
2. **Switching** between homes and creating another one.
3. **Invites:** create, replace, cancel, open and accept.
4. **A People page:** who is in the home, invite, add without an invite, remove access.
5. **A page for the invited person,** which survives signing in or registering.

## Not in this phase

Renaming or removing a person, leaving a home, deleting a home, handing it to another owner, invites by email, the navigation bars, and any expense. Settings come in Phase 11 and account deletion in Phase 17.

## Steps

Each step is one pull request.

| Step | Contains | The owner checks |
| --- | --- | --- |
| 1. Several homes in the API | Migration, household check by address, `/api/me`, and the smallest changes that keep the app working | The tests that one home cannot reach another |
| 2. Switching homes | Addresses with the home, switcher, "Create another home" | Two homes in two tabs, phone and web |
| 3. Invites in the API | All addresses for invites and people, limits, log | One invite from start to end |
| 4. People page | List, invite, link, add, remove access | Every state on phone and web |
| 5. Page for the invited person | Join, already in, ended, and surviving sign-in | The whole way with two browsers |
| 6. Live | Two real phones, computing times, cleaning up | A second person is in the real home |

Steps 1 and 3 contain a migration, so run `bun run db:backup` before each merge.

**Step 1 changes what `/api/me` answers.** A tab that was open before the deploy must be reloaded once.

## How it is built

### Several homes in the database

- `member.user_id` is no longer unique alone. Unique is now `household_id` and `user_id` together: several homes, but only once in each. Members without a login are not affected, because empty values never count as equal.
- `user_id` gets a normal index, because every start of the app looks for the homes of a person.
- This needs no rebuild of the table. See "What was tried".

### The household check

**Before,** the server knew the one home of a person. **Now,** the address says which home is meant, and the server checks that the person belongs to it:

`/api/households/:householdId/...`

1. `readSession` finds only the person. It no longer looks for a member.
2. `requireHousehold` is set once for the whole group of addresses, not in each route. It looks for the member with this person **and** this home.
3. No match answers 404 `household_not_found`, the same for a foreign home as for one that does not exist.
4. It sets `householdId`, `memberId` and `role`. Services and queries get the ID only from there, never from a request body.
5. `requireOwner` stands after it where needed and answers 403 `owner_only`.

- **Why in the address and not "the current home" in the session:** with two tabs open, a session has only one current home. An expense could land in the wrong one.
- **One test covers every address.** It goes through the list of routes and calls each one under `/households/:householdId` as a person of another home. A new route is included by itself.
- `findOwnMember` and `findOwnCategory` stay as they are.
- The log line takes the household ID only after the check.

### Addresses of the API

| Address | Who | Does |
| --- | --- | --- |
| `GET /api/me` | Signed in | Name, and the list of homes: ID, name, role, number of people |
| `POST /api/households` | Signed in | Creates a home |
| `GET /api/households/:householdId` | In the home | What `/api/me` held before, and which member is oneself |
| `POST /api/households/:householdId/members` | Owner | Adds a person without an invite |
| `DELETE /api/households/:householdId/members/:memberId/access` | Owner | Removes the login of an editor |
| `POST /api/households/:householdId/invites` | Owner | Creates or replaces an invite and answers with the secret, this one time |
| `DELETE /api/households/:householdId/invites/:memberId` | Owner | Cancels the open invite of this person |
| `POST /api/invites/open` | Everyone | Shows what the link leads to; changes nothing |
| `POST /api/invites/accept` | Signed in | Joins |

- **The app creates the ID of a new home and of a new person,** as planned for expenses. Two taps, or a second try after a lost answer, then save it once. This replaces the "one home for each login" rule, which did this until now.
- If a sent ID already exists, the server answers as if it had just saved it, but only if the home is owned by this person or the member belongs to this home. Otherwise it answers `invalid_input` for the field `id` and reveals nothing.
- `household_exists` and `no_household` are no longer needed and go.

### Invites

Table `invite`, as in `docs/plan.md`. `household_id` and `member_id` refer to `member` together, so the database refuses a mix of two homes.

- **The secret** is 32 random bytes. The database gets only its SHA-256 hash. A slow password hash is not needed, because nobody can guess 32 random bytes, and this costs almost no computing time.
- **The link** is the address of the app, then `/invite#` and the secret. A browser never sends the part after `#` to a server. The app sends it in the request body.
- **Creating** takes a member without a login, or the ID and name of a new adult. One batch adds the person if needed, deletes the earlier invite of this person, and saves the new one. A unique key on `household_id` and `member_id` allows only one. So only the newest link works.
- **Only adults** can be invited. A child or pet answers `invalid_input`; someone with a login answers `member_has_login`.
- **Valid for 7 days,** exactly 168 hours. The date is shown in the time zone of the device.
- **Opening never uses up the link.** Messaging apps load links for a preview. Only the button "Join" does.

**Accepting** is one batch of two statements, so everything or nothing is saved:

1. Give the member this login and the role `editor`, if the member has no login and the invite is open.
2. Mark the invite as used, if the first statement worked.

| Case | Result |
| --- | --- |
| Two people press "Join" at the same moment | One joins, the other gets `invite_ended` |
| The same person taps twice, or the answer was lost | Answers as joined |
| The person is already in this home | `already_in_household`; the link stays open for the right person |
| Expired, cancelled, replaced, used by someone else, or unknown | `invite_ended`, the same for all |

The role comes from the server and the name from the list. The Google name or email address decides nothing.

**Removing access** empties `user_id` and `role` of an editor, and deletes every link for this person. The person stays in the list with all their entries and can be invited again. Their next request to this home is refused. The owner cannot remove their own access; that answers `invalid_input`.

**Joining and removing access do not ask for a `version`,** unlike a form. Each names in the same statement what must be true: no login yet, or still an editor. Both raise the version, so an open form notices them.

### Addresses of the app

| Address | Shows |
| --- | --- |
| `/` | Leads on: an invite that is waiting, the home used last, the first home, or `/setup` |
| `/homes/$householdId` | Our home, as now |
| `/homes/$householdId/people` | People |
| `/setup` | Create a home. Also for someone who has one, with a way back |
| `/invite` | The invited person |

- **The home is part of the address.** So reloading, the back button and two tabs need no extra work. Pages of later phases go below it, such as `/homes/$householdId/expenses`.
- The home used last is remembered on the device, only as an ID. If it is gone, the first home opens.
- `household_not_found` loads `/api/me` again and leads to `/`. This happens when access was removed.
- Everything loaded has the home in its query key, so one home never shows data of another.
- The page gets the home as its `key`. A half-filled form then never moves to another home.
- **A second home starts without a name,** so nobody gets two called "Our home". The first one still suggests it.

### Switching homes

- **Where:** on the web, the name of the home at the start of the top bar. On a phone, above the page title. Until the navigation bars exist in Phase 5, the title of "Our home" is the button.
- **What opens:** a menu on the web, a sheet on a phone: the homes with role and number of people, a check at the open one, and "Create another home".
- **With only one home,** the web still shows the arrow. On a phone, the name above the title appears only from the second home on; until then, "Create another home" is in the title of "Our home", and from Phase 5 under "More".
- **For Phase 5:** with more than one home, the form for a new expense names the home, so nothing is entered in the wrong one.

### People page

| Person | Second line | At the end, for the owner |
| --- | --- | --- |
| Oneself | "You, owner" or "You, editor" | Nothing |
| Someone else with a login | Owner or Editor | Menu with "Remove access", with a question first |
| Adult without a login | "Adult, no login" | "Invite" |
| Adult with an open invite | "Invited, until 23 January" | Opens the invite |
| Child or pet | "Child, no login" | Nothing |

- An expired invite counts as none, so "Invite" is back.
- An editor sees the list without the actions.
- Until the navigation exists in Phase 5, "People" in the list on "Our home" leads here.
- **"Invite"** first says what the person will be able to do, and creates the link after "Create link".
- **"Invite someone"** asks only for a name. **"Add without an invite"** is the form of the setup page.
- **After creating,** the sheet shows the link once, with a copy button and "Share link". Sharing uses the share window of the device; where the browser has none, only copying is offered. Closing that window is not an error.
- **With an open invite,** the sheet offers "Create a new link" and "Cancel invite". Cancelling keeps the person in the list.

### The invited person

| Situation | What the page shows |
| --- | --- |
| Not signed in | Who invites, to which home, as whom. "Continue with Google", or create an account or sign in with email |
| Signed in | The same with "Join Our home", the account in use with "Use another account", and "Not now" |
| Signed in, with other homes | In addition, that they keep them |
| Already joined with this link | Leads to the home, because people use the old message to open the app |
| Already in this home, link for someone else | "You are already in Our home. This link is for Sam." |
| Ended | That links work once, for seven days, and to ask for a new one. "If you have joined already, sign in." |

- The page for an ended link does not name the inviter, unlike the older picture. Otherwise an old link would reveal names forever.
- **Surviving the sign-in:** the page keeps the secret in `sessionStorage`, which belongs to this tab. Google and registering both lead back to `/`, and `/` leads to the waiting invite. So nothing changes in the sign-in itself, and no secret goes to Google or Better Auth.
- Only an open invite waits. It is forgotten after joining, after "Not now", when the link has ended, and when the person is already in the home. Otherwise every start of the app would lead here again. Signing out keeps it, for "Use another account".
- **The secret stays in the address** while the page is open. Some messaging apps open links in their own browser, where Google refuses to work. "Open in Safari" or "Open in Chrome" then still has the whole link. Signing in with a password works everywhere.
- Google's status "Testing" does not stop an invited person, because we ask only for name and email. See [Manage App Audience](https://support.google.com/cloud/answer/15549945).

### Parts to reuse and to add

| Reused | For |
| --- | --- |
| `ListGroup`, `ListRow`, `Avatar`, `PageHeader`, `ResponsiveOverlay`, `ConfirmDialog`, `Menu`, `Button`, `IconButton`, `SplitLayout` | All pages |
| `useAppForm`, `useOpening`, `useErrorText` | Both forms |
| `newMemberSchema`, `readBody`, `AppError`, `findOwnMember` | API |

| New or moved | Why |
| --- | --- |
| `MemberForm` and its schema move from `features/setup` to `apps/web/src/shared` | A second feature uses them |
| `GoogleButton` and the frame of `SignInLayout`, now `BrandLayout`, move to `apps/web/src/shared` | Same. The frame takes its panel texts from outside |
| `ListRow` can be chosen, with a check | Switcher. Shown in the kitchen sink |
| `PageHeader` can place something beside its title (`titleMenu`) | The list of homes opens from the title of "Our home". The places in `TopBar` and above a page title wait for Phase 5, where they are first used |
| `ResponsivePopover` in `packages/ui` | The list of homes: beside its button on the web, a sheet on a phone. The calendar of Phase 5 can use it too |
| `AddRow` in `apps/web/src/shared` | The last row, "Create another home" or "Add a person or pet" |
| `CopyField` in `packages/ui` | The link with its copy button |
| `useGoBack` and `useFailureToast` in `apps/web/src/shared` | The way back from a page, and a failed button without a form. Both were written once before, in one page each |
| `formatDay` in `packages/i18n` | "23 January" |
| Icon `content_copy` | Copy button |

No new package is needed.

### Limits and logs

- `/api/invites/*` counts by IP address, 10 a minute, together with signing in. Joining takes at most five of these requests.
- At most 20 people in a home, as in the setup, without archived ones. Requests at the same moment can pass the check together, as with the number of homes.
- The secret, its hash and all names never appear in a log. The existing log test covers the new addresses.

### Error codes

| Code | Status |
| --- | --- |
| `household_not_found` | 404 |
| `owner_only` | 403 |
| `too_many_households`, `too_many_members` | 409 |
| `member_has_login`, `already_in_household` | 409 |
| `invite_ended` | 410. Replaces `invite_expired`, which the docs use as an example |

## What was tried

On 2027-01-01, in a copy outside the repository:

| Question | Result |
| --- | --- |
| Can the "one home" rule go without rebuilding the table? | Yes. The migration only drops one index and creates two. `db:check` accepts it |
| Does the database keep a person from being twice in one home? | Yes |
| Can someone with an own home join another? | Yes |
| Two people accept at the same moment | Exactly one joins |
| Same person twice, expired link | No second change |
| Someone who is already in the home accepts | Refused, and the invite stays open |

**Not tried:** the way through Google with a waiting invite, real messaging apps, sharing on a real phone, and the computing time on Cloudflare.

## Tests

- **Access:** every address under a home as a stranger, without a sign-in, and after access was removed. Owner addresses as an editor.
- **Invites:** every row of the two tables "Accepting" and "The invited person"; a replaced and a cancelled link; exactly 7 days, one moment before and after; a member of another home.
- **Secrets:** the database and the log hold neither the secret nor the link.
- **Browser:** owner invites and a second browser joins, once with a new account and once with an existing home; switching; two tabs with two homes; only the keyboard; axe in light, dark and right to left.
- The Google way is tested with the invented Google.
- Alex's home in the sample data gets an adult without a login.

## The owner's part

- [x] Approve this file and the drawings.
- [ ] Run `bun run db:backup` before merging steps 1 and 3.
- [ ] Send a real invite through the messaging app your family uses, and join from the second phone.

## Done when

**Homes**

- [x] One login owns a home and is editor in another, and sees the right people and categories in each.
- [x] A test proves for every address that a home of others is refused exactly like one that does not exist.
- [x] Two tabs show two homes, and a change in one never reaches the other.
- [x] Creating a home twice with the same ID saves it once. The 11th own home is refused.
- [ ] The homes that existed before the migration still work on the public address.

**Invites**

- [x] Someone new, and someone already in the list, can be invited.
- [ ] A second person joins the first home from their own phone, and no extra home is created.
- [x] Used, expired, cancelled, replaced and invented links all show the same page.
- [x] Of two people who accept at the same moment, one joins.
- [x] The invite survives Google, registering with a password, and signing in with a password. Google was tested with an invented answer; step 6 tests the real one.
- [x] An editor cannot invite, add, cancel or remove access, also not by calling the API directly.
- [x] After access is removed, the next request is refused, and the person's name stays in the list.
- [x] No secret is in the database or in a log.

**Screens**

- [x] All pages work in light, dark and right to left, with a keyboard, and without a mistake found by axe.
- [ ] The computing time of `/api/me`, opening a home, and opening and accepting an invite is written here.

## Changes to other documents

To be made in the step that builds them, after the owner's yes to this file:

| Document | Change |
| --- | --- |
| `AGENTS.md`, "Data safety" | Instead of "Take the household from the signed-in session, never from the request": "The address names the household. The shared check proves that the signed-in person belongs to it, before anything else runs. Never take it from a request body" |
| `AGENTS.md`, "Code" | `invite_ended` as the example |
| `docs/plan.md`, "Phase 4" and "Screens" | Several homes, the new invite, People page |
| `docs/plan.md`, "Data model" | The household rule, `member.user_id`, and one login to many members in the text and the picture |
| `docs/plan.md`, "Export and account deletion" | The rules apply to each home of the person |
| `docs/plan.md`, "Look and layout" | Where the switcher is |
| `GLOSSARY.md` | "People" on screens, editor, invite |
| `docs/phases/phase-05.md` | The switcher in the navigation, the way to People, and the home's name in the expense form |
| `docs/phases/phase-06.md` | A waiting entry remembers its home |
| `docs/phases/phase-11.md` | Renaming and removing people, leaving a home |
| `docs/agent-notes.md` | The note about a key for each page |
