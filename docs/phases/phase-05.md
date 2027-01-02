# Phase 5: Everyday expenses

**Status:** in progress. Approved by the owner on 2027-01-02.

## Progress

Last updated: 2027-01-02.

- **Done:** step 1, adding and listing in the API, with the migration `0005_expenses.sql`. Its tests prove the rules of "Saving twice", adults as payers, archived rows, and every ID of another home when adding.
- **Done:** step 2, changing, deleting and undo in the API. Its tests prove every row of "Changing, deleting and undo", also at the same moment, archived rows when editing, and every ID of another home.
- **Done:** step 3, both bars, "More", the profile menu, switching homes, and the month as a list with arrows and totals. Its browser tests prove the right month in the time zone of the home and with a start day of 25. Since step 8, a table takes the place of the list from 1024 px.
- **Done:** step 4, `DayCalendar`, `MonthGrid` and `DateField`, in the kitchen sink only. Browser tests prove the keyboard, right to left, a budget month from 25 January to 24 February in one grid, devices in other time zones, and that the calendar is downloaded only when it is opened.
- **Done:** step 5, the form for a new expense, the four categories, the refund switch and "Undo". Its browser tests prove three taps plus the amount, a lost answer, two homes and only the keyboard. Open: "Save" above the keyboard of a real phone. The owner saw the first version on 2027-01-02 and changed four things: the look of a chosen category, typing too many decimals, the locked form after a lost answer, and long names. They are built; the owner has not seen them yet. What has no drawing is listed in `docs/design/README.md`.
- **Done:** step 6, changing, refunding and deleting, with "Undo" and the message about another change, and the hint for a pasted minus. Its browser tests prove two people with the same expense against the real API, a lost answer to changing, deleting and "Undo", and an old category or person that stays. The owner saw pictures of these screens on 2027-01-02 and changed the two about a change by someone else. They were never drawn and are listed in `docs/design/README.md`.
- **Done:** step 7, choosing a month or a day, filters and search. It is split into two pull requests, so each can be reviewed in about ten minutes. Browser tests prove the days of a budget month that starts on day 25, the keyboard, the back button on a phone, and that the calendar is downloaded only when it is opened. Others prove the total of a category with a refund, every filter together with the search and one day, and the messages about a hidden expense. The owner saw pictures on 2027-01-02 and changed one thing, "Anyone" in "Paid by". What has no drawing is listed in `docs/design/README.md`.
- **Done:** step 8, the table from 1024 px and its first row for adding. Its browser tests prove several expenses in a row with only the keyboard, also against the real API, a lost answer, one day, refused amounts, long names at 1024 px, and a row that is filled in while another month loads or the window gets narrow. The owner saw pictures on 2027-01-02 and changed two things: the category stands before the note, and the row has no way to a refund. What has no drawing is listed in `docs/design/README.md`.
- **Open from the screens:** light, dark, the keyboard and axe are proven for every page. Right to left is proven for our own layout in the app, and for menus and selects only in the kitchen sink: the app has no language yet that is written from right to left.
- **Remains:** step 9. The owner saw the first version of "More", the profile menu and the list on the web on 2027-01-02 and accepted them.

**Goal:** adding an expense takes three taps plus the amount. Everyone in the home sees the same list for the month, and can correct, delete and filter it.

**Read first:** `AGENTS.md`, `docs/coding-standards.md`, `GLOSSARY.md`, and in `docs/plan.md` the sections "Dates and time zones", "Two people editing the same entry", the table `expense` under "Every field", and "Look and layout".

**Started before Phase 4 was complete,** with the owner's yes. Open there: a real invite between two phones, and the computing times. Some phone checks of Phases 2 and 3 are open too. They change no code here, but **the real invite must work before the week of testing,** because both adults need a login in the same home.

**Based on** the code of `main` on 2027-01-02, after pull request 29.

**Design:** "Expenses, Phase 5", "Add expense, Phase 5", "Choosing a month, a day or a period", "Expenses on a phone, Phase 5" and "Switching homes" in `docs/design/README.md`. Not drawn: editing, the message about someone else's change, the filter panel, the profile menu, and "More" with only the pages that exist. Show the owner the first built version of these before finishing.

## Decisions

Made by the owner on 2027-01-02:

| Question | Decision | Why |
| --- | --- | --- |
| Whose use decides the four categories? | The whole home's, counted together | Both phones show the same, and it is easy to explain |
| Who can be chosen in "Paid by"? | Adults only; the API refuses anyone else. "For whom" offers everyone | Shorter list. Children and pets do not pay |
| What does search look through? | Only the month or day shown | Needs no new request and always fits the total beside it |
| What is the title of a row in the list? | Always the category. The note stands in the second line, after who paid | The owner wants the same kind of title in every row |
| How does a chosen category look? | Light fill, border and check mark. Only "Save" looks like the main button | Two filled buttons competed with each other |
| Where does a category from "More" stand? | In its own button beside the four. "More" stays, and is never shown as chosen | It was not clear that "More" still opens the others |
| More decimals than the currency has? | The digit does not appear, and a quiet hint explains thousands | No red error while typing. Without the hint, someone who means 1,250 could save 1.25 |
| What if the answer to a new expense is lost? | The form is locked until the app knows whether it is saved. "Try again" sends exactly the same | Nobody edits something that may be saved already. This replaces the question which of two versions to keep |
| Someone else changed it while I was editing | Cards "Saved now" and "Your change", buttons "Keep what is saved" and "Save my change" | Clearer than "Current" and "Mine" |
| Someone else changed it before I deleted it | One card, "Saved now", with "Keep expense" and "Delete expense" | Two cards looked like a choice between versions, which deleting does not offer |
| What does a filter without a choice say? | "Paid by" says "Anyone". "For whom" says "All expenses" | "Everyone" is a real value of "For whom", so "Anyone" beside it would be unclear |
| Arrows for the month on a phone? | None; the calendar takes their place | There is no space |
| Order of the columns in the table? | Date, category, shop or note, paid by, for whom, amount | The category matters more than the note, as in the list |
| A refund in the first row of the table? | No, and no button for it there. A pasted minus is refused with "For money back, use "Add expense"." | The row is for a new expense. The form has the switch |
| Two crosses while searching on a phone? | Both stay: one empties the field, the other closes the search | The owner finds them fine |

Made in this plan, and approved with it:

| Question | Decision | Why |
| --- | --- | --- |
| Fields for fixed costs | Not in the table yet. Phase 7 adds them | Tried: they can be added later without rebuilding the table |
| How a refund remembers its kind | Nothing is stored in this phase: every expense entered by hand is an everyday cost, and so is its refund. From Phase 7, the API copies `recurring_rule_id` from the original | There are no fixed costs yet |
| Archived categories and people | A new expense cannot use them. An edited one may keep what it already has | Old expenses stay correct, and hidden things do not come back |
| Pages that do not exist yet | Not shown in the navigation | A link that leads nowhere helps nobody |
| Future dates | Allowed | Something paid in advance is normal |
| Amount of 0 | Refused | It is always a mistake |
| Empty amount | Shows 0.00, as in `docs/plan.md`. The pictures show 0 | If a picture and a rule differ, the rule is correct |
| First day of the week | Monday, as drawn | A setting can follow in Phase 11 |
| Package for the calendar | `@daypicker/react`, the new name of React DayPicker since version 10 | Its authors advise it for new projects. The old name still works |

## What this phase delivers

1. **The expense table** and its addresses in the API.
2. **The navigation:** bar at the bottom of a phone, bar at the top on the web, with switching homes, People and signing out.
3. **Expenses:** the month as a list on a phone and as a table on the web, with totals, filters, search and a calendar.
4. **Add expense,** with refund and "Undo".
5. **Edit, refund and delete,** with a message when someone else was faster.
6. **A week of use** by both adults.

## Not in this phase

Fixed costs and the chips "Everyday", "Fixed" and "All" (Phase 7), entering without a connection and "Waiting" (Phase 6), what is left of a budget in the message after saving (Phase 9), editing categories (Phase 11), other currencies (Phase 12), a list of deleted expenses, and sorting the table.

The list of categories on "Our home" goes, and comes back with the editor in Phase 11. Until then, categories are seen in the form.

## Steps

Each step is one pull request on top of the one before, and they are merged in this order.

| Step | Contains | The owner checks |
| --- | --- | --- |
| 1. Add and list in the API. **Migration** | Table, adding, loading a period, sample data | The tests that one home cannot reach another |
| 2. Change and delete in the API | `edit_conflict`, delete, undo | The tests with two people |
| 3. Navigation and month list | Both bars, switcher, People, "More"; the month as a list, with arrows and totals. Replaces "Our home" | Every way through the app, phone and web |
| 4. Calendars in `packages/ui` | `@daypicker/react`, `DayCalendar`, `MonthGrid`, `DateField`, in the kitchen sink only | The calendars beside the drawings |
| 5. Add expense | The form, the four categories, refund switch, "Undo" | Adding on phone and web |
| 6. Edit, refund, delete | The form for an existing expense, and the message about another change | Two browsers change the same expense |
| 7. Filters, search and calendar | Filters, search, choosing a month or day | Finding an expense |
| 8. Table on the web | The table, with its first row for adding | Adding several in a row |
| 9. Live. **With the owner** | Computing times, real phones, the week of testing, and what it shows | Both adults use it for a week |

- **Before merging step 1:** `bun run db:backup`.
- **Step 3 has no button for adding yet.** So the live app shows an empty month until step 5. Merging 3 to 5 on the same day avoids this.
- **After step 3,** old bookmarks of "Our home" lead to Expenses.

## How it is built

### The table

As in `docs/plan.md`, without the four fields for fixed costs:

`id`, `household_id`, `date`, `amount_minor`, `currency`, `category_id`, `description`, `paid_by`, `for_whom`, `created_by`, `deleted_at`, `version`, `created_at`, `updated_at`

- **Category and the three members refer to both columns,** `household_id` and `id`. So the database itself refuses a category or person of another home.
- **One index** on `household_id` and `date`. It finds one month without reading the others.
- **Deleting a household deletes its expenses.** A member or category with expenses cannot be deleted, only archived.

**What Phase 7 adds:** `recurring_rule_id`, `recurring_series_id`, `recurring_month`, `manually_edited` and the unique key for posting. One thing will be weaker: a column added later can refer only to the ID of the rule, not to household and ID together. This is acceptable, because the app never sends this ID for an expense; the server copies it from a rule or an original it has already checked. Checking both in the database would need the rules table now, before its phase.

### Addresses of the API

All below `/api/households/:householdId`, so the household check covers them. Everyone with a login in the home may use them.

| Address | Does |
| --- | --- |
| `GET /expenses?start=&end=` | The expenses of a period, newest day first. At most 366 days |
| `POST /expenses` | Adds one |
| `PUT /expenses/:expenseId` | Saves the whole form, with `version` |
| `DELETE /expenses/:expenseId?version=` | Hides it, and answers with the new version |
| `POST /expenses/:expenseId/restore` | Brings it back, with `version` |

- `GET /api/households/:householdId` also answers with `monthStartDay` (step 3) and, for each category, `recentUses` (step 5).
- **The app works out the period** with `budgetMonthPeriod` from `packages/core`. So the same address fits a month, a start day other than 1, and later the report.
- **The amount comes with its currency.** Until Phase 12 the API refuses any other than the display currency.
- **Every ID in a request is checked,** when adding and when changing: category, paid by, for whom, and the expense itself.
- **Paid by must be an adult.** A child or pet of the home answers `invalid_input` for the field `paidBy`.

### Saving twice

The app creates the ID. The server inserts only if the ID is free, in one statement.

| The ID exists | Answer |
| --- | --- |
| In this home, with the same content | As if just saved |
| In this home, other content, never changed since (`version` is 1) | `edit_conflict`. The form never causes this, because it sends the same content until the answer is clear. It protects any other sender, such as the waiting entries of Phase 6 |
| In this home, changed or deleted since | As if just saved. The later change stays |
| In another home | `invalid_input` for the field `id`. Reveals nothing |

**In the form,** each answer has one of three meanings:

| Answer | Meaning | The form |
| --- | --- | --- |
| The expense | Saved | Goes on as after every save |
| No connection, no answer within 20 seconds, a mistake of the API, or a stop by Cloudflare | Unclear | Stays locked, and offers "Try again" and "Close" |
| Any other refusal | Not saved | Is unlocked, so the person can correct it |

- **While saving, everything is locked too.** The app repeats an unclear try once by itself.
- **After an unclear try,** only an answer about this expense settles it: the expense itself, or `invalid_input`, `category_not_found` or `member_not_found`. The API looks for the ID before it checks the content, so these three prove that nothing is saved. Others, such as `too_many_requests`, come before that and leave it unclear.
- **Closing while it is unclear** says that the expense may have been saved, and loads the list again. If the form was closed while saving, the message waits for the answer.
- **Changed or deleted by someone else before "Try again":** the answer has a `version` above 1. The app then says that it was saved and changed or deleted since, without an amount and without "Undo", which would take back the change of the other person. The answer does not say which of the two happened; the list shows it.

### Changing, deleting and undo

- Each is one statement that names the household, the ID, the `version`, and whether the expense must be deleted or not. It raises the version.
- If it changes nothing, the server reads the row and answers:

| Found | Answer |
| --- | --- |
| Nothing in this home | `expense_not_found`, 404 |
| A deleted one | `expense_deleted`, 410 |
| Another version, but exactly the values that were sent | As if just saved. This covers a lost answer, and two people with the same correction |
| Another version | `edit_conflict`, 409, with the current expense in `details` |

- **Undo after adding** deletes with the version from the answer. **Undo after deleting** restores. If someone changed the expense in between, undo does nothing and says so.
- **Deleting and restoring are not repeated automatically** after a failure. The list loads again, and the person can try again; see "Edit, refund and delete".
- `details` is new in the shared error shape, as planned in "Errors, logs, limits and monitoring". It never reaches the log.

### The four categories

- The server counts the categories of the **last 100 expenses** of the home, by date. It reads at most about 200 rows, however long the home exists, and needs no clock.
- `rankCategories` in `packages/core` sorts: most used first, then Groceries, Dining out, Shopping and Car, then the order of the home.
- **A new home** therefore shows exactly the four of the drawings.
- "More" shows all categories in the same order. A category chosen there gets its own button beside the four, as long as it is chosen. "More" always stays.
- The order is fixed while a form is open.

### Navigation

| Place | Phone | Web |
| --- | --- | --- |
| Expenses | Bar at the bottom | Bar at the top |
| Add expense | In the bar (step 5) | Button at the end of the bar (step 5) |
| Switching homes | Name above the page title, from the second home on | Name at the start of the bar, always |
| People, signing out | "More" | Menu under the profile icon |
| Creating another home | "More" while there is one home, then in the list of homes | In the list of homes |

- `/homes/$householdId` leads to `/homes/$householdId/expenses` until the month screen of Phase 9.
- The bars stand around every page of a home, also People. The form for adding belongs to this frame, so it opens from every page.
- **Only one `main`:** both `AppFrame` and `Page` have one now. `AppFrame` gives its own up.

### Expenses

- **Month and day are in the address:** `?month=2027-01` or `?day=2027-01-15`. So reloading, the back button and two tabs work. Without either, it is the current month in the time zone of the home. Filters and search are not in the address, because a search can be private.
- **All of a month is loaded at once.** Filters, search and totals are worked out on the device, in `packages/core`.
- **Phone and narrow web, below 1024 px:** rows by day, with a total for each day. **From 1024 px:** the table, because six columns do not fit below.
- **Title of a row in the list:** always the category, never the note. Second line: who paid, then the note if there is one, such as "Sam, Lunch".
- **Total:** "Total spent in January". With a filter or search it adds "3 of 24 expenses", so nobody takes a part for the whole.
- **Filters:** category, paid by, for whom; one value each. Without a choice, "Paid by" says "Anyone", and the other two say "All expenses". On the web three menus, on a phone one panel. They stay when the month or day changes, and while another page of the home is open. A chosen one is named, such as "Category: Groceries", and can be taken away. Archived ones cannot occur before Phase 11.
- **Search** ignores upper and lower case, and looks in the note and the name of the category.
- **Nothing there:** an empty month offers "Add expense", in the table with its first row; an empty result offers "Clear filters", "Clear search" or "Clear filters and search", whichever fits.

### The calendar

- `MonthGrid` shows twelve months, `DayCalendar` the days. Both take and give calendar dates as text, never a `Date`, so no time zone can move a day.
- A dot marks days with expenses; today has an outline. Choosing a day shows only that day, and "Show all of January" leads back.
- **If the month starts on another day,** the days of that budget month stand in one grid, such as 25 January to 24 February.
- **Choosing a month** shows it at once and leaves the calendar open, because a day of that month can be next. Choosing a day closes it.
- **The arrows on the web** move one day while only a day is shown, also into the next month. A phone has no arrows, as drawn.
- **A message after saving or "Undo"** names the day of the expense when the month or day on screen does not show it, and says when the filters or the search hide it.
- **Loaded only when opened,** because it is about 20 KB compressed.
- Words for months and days come from `packages/i18n`.
- `DateField` opens the same `DayCalendar` in a form.

### Add expense

- **Three taps plus the amount:** add, category, save. Date is today on this device, paid by is oneself, for whom is everyone.
- **On a phone** these three stand in one line with "Change", which opens the details. On the web they are always visible.
- **"Save" must stay above the phone's keyboard.** Safari before 27.3 lets the keyboard cover the bottom of the page, and newer versions still have [an open mistake](https://bugs.webkit.org/show_bug.cgi?id=332686) with the setting for it. So the full screen panel follows `visualViewport`, the part that can be seen.
- **With more than one home,** the form names the home under its title.
- **Typing an amount:** letters, spaces and a minus are not accepted. A digit beyond the decimals of the currency does not appear, and a quiet hint says "Write thousands without a separator, such as 1250." until the amount changes. Screen readers say it at once. A second separator stays visible and is refused on saving.
- **Pasting an amount:** only one amount is accepted, with a currency around it, such as "Fr. 50" or "12,50 EUR"; the currency is left out. 1 250 becomes 1250, and "25,-" becomes 25, because this dash stands for the cents. Anything else, such as 1,250 or 5-10, is refused as a whole with the same hint, and what stood there before stays.
- **Pasting a minus,** such as -25, −25, 25- or (25), is refused as a whole with its own hint: "For money back, turn on Refund." The app does not turn the switch on by itself, because a bank statement shows normal costs with a minus too. With the switch on, -25 is accepted as 25, because it then means the same. On a phone, the hint also opens the details, where the switch is. The hint also comes for a minus typed beside an amount, which looks the same to the app as -25 pasted over 25. The owner decided the refusal on 2027-01-02. The first row of the table has no such switch, so its hint says "For money back, use "Add expense"."
- **Saving checks the decimals again,** because removing a separator from 1,2.50 leaves 1,250. This is the same for every amount field of the app.
- **Refund** is a switch and saves the amount as negative.
- **After saving,** the form closes, Expenses opens, and a message offers "Undo". If the month or day on screen does not show the expense, the message names its day.
- **"Save and add another"** on the web empties the form, keeps the date, and uses a new ID.
- **A failed save** keeps the form, its content and its ID. Whether it can be edited depends on the answer; see "Saving twice".

### Edit, refund and delete

- **Tapping a row opens the same form** with its values and all details. "Add refund" and "Delete" stand between the fields and "Save", always in view.
- **Saving without a change** closes the form and sends nothing, so nobody else gets a conflict from it.
- **An archived category or person** stays as it is and shows "Not listed", because the home does not load its name. Phase 11 brings the names.
- **Deleting asks nothing,** because the message offers "Undo" for 8 seconds. After that, the app has no way back.
- **"Add refund"** opens the form for a new entry: the same amount, category, paid by, for whom and note as last seen, with today's date and the switch on. The original stays unchanged. A refund has no "Add refund". While something typed is not saved yet, the button is disabled, because the other form would discard it.
- **When someone else was faster,** the form stays open and shows "This expense was changed while you were editing" with both versions side by side, "Saved now" and "Your change", and only what differs. "Keep what is saved" closes it; "Save my change" sends the new version, so a third change is noticed too.
- **If it was deleted in the meantime,** the form says so and can only be closed.
- **Deleting what someone else has changed** asks again: "Someone changed this expense before you deleted it, so it is still here. Delete it anyway?" One card, "Saved now", shows the whole expense, with a small "was €34.20" under a changed value. There is no second card, because there is no version to choose. "Keep expense" closes the form and changes nothing; "Delete expense" deletes it. Whoever wants the earlier values back keeps the expense and edits it. If deleting is refused, the form shows the current values, so "Save" cannot bring back the old ones. If only the version is another one, it is deleted without a question.

**After a lost answer,** nothing may be edited until it is clear what happened, as for a new expense:

| What was sent | What the person sees | What settles it |
| --- | --- | --- |
| A change | The locked form, "Try again" and "Close". The app repeats it once by itself | The saved expense, or any answer about this expense |
| Deleting | The same. Never repeated by itself | `expense_deleted` after an unclear try means that it worked. "Undo" then uses the next version, so it does nothing if someone changed the expense before it was deleted |
| "Undo" | A message that nobody knows yet, with "Try again" | After adding: `expense_deleted` means that it worked. After deleting: `edit_conflict` means that it is back, because only an expense that is not deleted gets this answer |

- **After an unclear delete, `expense_deleted` does not say who deleted it.** "Undo" is offered all the same: in nearly every case it was this person, and both wanted to delete the same version.
- **Without an unclear try before it,** `expense_deleted` means that someone else did it, and there is no "Undo".

### The first row of the table

Date, category, note, paid by, for whom, amount and a button. The owner decided this order on 2027-01-02. It uses the same schema and the same saving as the form. Enter saves, the row empties, and the focus returns to the category, the first field to fill in. Typing its first letters chooses one, without opening the list. A refund needs the form. When one day is shown, the row starts with that day.

- **The date of each new row** is the day on screen, or today on this device. An empty row follows when another day is chosen. A filled one keeps its date.
- **The row is always there,** also in an empty month, when nothing is found, and while a month loads. So what is typed stays when the month changes. Leaving the page empties it, like closing the form.
- **A pasted minus** is refused as a whole, with the quiet hint "For money back, use "Add expense"." and no button. The owner decided this on 2027-01-02.
- **After a lost answer** the row is locked, with "Try again" and "Clear row". "Clear row" does what "Close" does in the form, and so does leaving the page.
- **When the window gets narrower than 1024 px** while the row is filled in, the table stays and scrolls sideways until the expense is saved. Otherwise the list appears.
- **A row of the table opens** with a click anywhere. For the keyboard, its category is the button.
- **No totals per day** in the table, as drawn. The list has them.

### Parts to reuse and to add

| Reused | For |
| --- | --- |
| `AppFrame`, `TopBar`, `BottomBar`, `PageHeader`, `HomeSwitcher`, `BottomSheet`, `Menu` | Navigation |
| `ListGroup`, `ListRow`, `SectionHeader`, `Amount`, `Table`, `EmptyState`, `LoadState`, `SearchField`, `Chip` | Expenses |
| `AmountInput`, `OptionGrid`, `Select`, `Switch`, `TextField`, `PickerField`, `ResponsiveOverlay`, `ResponsivePopover`, `Banner`, `useToast` | Forms |
| `useAppForm`, `useOpening`, `amountText`, `useErrorText`, `useFailureToast`, `CATEGORY_ICONS` | Forms |
| `budgetMonthOf`, `budgetMonthPeriod`, `calendarDateIn`, `sumAmounts` | Months and totals |
| `requireHousehold`, `findOwnMember`, `findOwnCategory`, `readBody`, `AppError` | API |
| The sample form in `apps/web/src/dev/layout/expense-form.tsx` | Pattern only. It stays in the kitchen sink |

| New or changed | Where | Why |
| --- | --- | --- |
| `newExpenseSchema`, `expenseChangeSchema`, `expenseSchema` | `packages/schemas` | Input, and the answer the app reads from `details` |
| `rankCategories`, `filterExpenses`, `groupByDay` | `packages/core` | Rules with tests |
| `formatCalendarDate`, `formatMonth`, `currencySymbol` | `packages/i18n` | "15 Jan", "January 2027", "€" |
| Hooks for loading, adding, changing, deleting, restoring | `packages/api-client` | |
| `readQuery`, beside `readBody` | `apps/api/src/shared` | Checks `start`, `end` and `version` |
| `DayCalendar`, `MonthGrid`, `DateField` | `packages/ui` | Planned in `phase-02.md` |
| `TopBar` and `PageHeader` take the button for switching homes; `BottomBar` works without adding until step 5 | `packages/ui` | Places planned in Phase 4 |
| `Table` can open a row; `TextField`, `Select` and `PickerField` get a small size | `packages/ui` | Table and its first row |
| `AmountInput` takes its placeholder from outside | `packages/ui` | 0.00, or 0 for yen |
| `useIsPhone` gets a sibling for 1024 px, `useIsWide` | `packages/ui` | List or table. Showing both would create two forms |
| `HomeSwitcher` moves to `apps/web/src/shared` | `apps/web` | Used by the frame |

**New package:** `@daypicker/react` 10.0.3, in `packages/ui` only. It brings `date-fns` and `@date-fns/tz`. The lint rule that keeps React DayPicker inside `packages/ui` gets the new name.

### Error codes

| Code | Status |
| --- | --- |
| `edit_conflict` | 409, with `details` |
| `expense_not_found` | 404 |
| `expense_deleted` | 410 |

## What was tried

On 2027-01-02, in a copy outside the repository, with the local database:

| Question | Result |
| --- | --- |
| Does the database refuse a category, payer or "for whom" of another home? | Yes, all three. An empty "for whom" is accepted |
| The same ID three times at once | Saved once |
| Two changes with the same version at once | One is saved, the other changes nothing |
| Deleting a member with expenses; deleting a household | Refused; works and removes its expenses |
| One month out of 3,000 expenses | Reads 187 rows for 93 results |
| Categories of the last 100 expenses | Reads 200 rows |
| Can Phase 7 add its fields later? | Yes, without a rebuild, and existing rows stay |
| And a check of household and rule together? | Only with a rebuild. The migration written by drizzle-kit failed while copying the rows. `db:check` refuses it |
| `@daypicker/react` 10 with React 19, Vite and our styles | Works. 20 KB compressed in a file of its own, loaded on opening |
| Calendar from right to left, with arrow keys | Works |
| 25 January to 24 February in one grid | Works, also with arrow keys across the two months |
| axe on the calendar | Two mistakes from its own English labels. Our labels must replace them |
| Known security problems | None of level high or above |

**Not tried:** the phone's keyboard with "Save" above it, whether the keyboard opens by itself on an iPhone, and the computing time on Cloudflare. The first two need a real phone.

## Tests

- **Access:** the existing test of all addresses covers the new ones. In addition, for adding and changing: a category, payer and "for whom" of another home, and an expense of another home for changing, deleting and restoring. Each is refused like one that does not exist.
- **Paid by:** a child and a pet of the same home are refused, when adding and when changing.
- **Archived:** refused for a new expense, kept when editing, refused when changing to another archived one.
- **Saving twice, changing, deleting and undo:** every row of the tables above, also at the same moment.
- **Money:** a refund lowers the total of its category; 1,250 never becomes another amount, typed or pasted, and is explained; yen without decimals; no other currency; 0.
- **Dates:** the last evening of a month in another time zone; a start day of 25; 29 February.
- **Log:** no amount, note or name, also for `edit_conflict`.
- **Browser:** three taps plus the amount; two browsers with the same expense; undo after adding and deleting; "More"; filters; a day; the first row; switching homes with an open form; only the keyboard; axe in light, dark and right to left.

## The owner's part

- [x] Approve this file.
- [ ] Run `bun run db:backup` before merging step 1.
- [ ] Say yes to each merge. Each one puts the app online.
- [ ] Look at the screens that are not drawn.
- [ ] Finish the real invite of Phase 4, so both adults are in the same home.
- [ ] Try adding on both phones: does the keyboard open by itself, and is "Save" visible above it?
- [ ] Allow Wrangler once for measuring the computing times.
- [ ] Use the app for a week, both adults.

### The week of testing

- **Needs:** steps 1 to 8 merged and online, and both adults in one home.
- **Enter real everyday costs.** They stay; nothing is deleted after the week. To play around, create a second home.
- **Leave out rent and other fixed costs** until Phase 7. Entered by hand, they count as everyday costs, and later against a budget.
- **Write down** what was forgotten, what took too long, and which category was hard to find.
- At the end, the owner decides what changes before Phase 6.

## Done when

**Adding**

- [x] On a phone, a normal expense takes three taps plus the amount.
- [x] A new home shows Groceries, Dining out, Shopping and Car; later the four used most.
- [x] A refund lowers the total of its category.
- [x] Sending the same expense twice saves it once. After a lost answer, nothing can be edited until it is clear whether the expense is saved.
- [x] With two homes, the form names the home.
- [x] 1,250 never becomes another amount without a word, typed or pasted.

**Changing**

- [x] Of two people who save the same expense, the second is told, sees the current values, and keeps what they typed.
- [x] Deleting and adding can be undone.
- [x] No category, person or expense of another home can be used or reached. A test proves it for every ID.

**Finding**

- [x] The list shows the right month, also with a start day of 25, and its total fits the rows shown.
- [x] Filters, search and one day work together.
- [x] People, switching homes and signing out can be reached on phone and web.

**Screens**

- [ ] All pages work in light, dark and right to left, with a keyboard, and without a mistake found by axe.
- [ ] On both real phones, "Save" is visible while the keyboard is open.

**Live**

- [ ] The computing time of loading a month, adding and changing is written here.
- [ ] Both adults used it for a week, and the owner decided what changes.

## Changes to other documents

The decisions are in `docs/plan.md` since this file was approved: "Phase 5", "Entering expenses offline" and "Every field". The others are made in the step that builds them:

| Document | Change |
| --- | --- |
| `AGENTS.md`, "Stack" | React DayPicker is installed as `@daypicker/react` |
| `bunfig.toml`, lint rule | The new package name |
| `docs/design/README.md` | The list below 1024 px, 0.00, and the first versions of what was not drawn |
| `docs/phases/phase-02.md` | `DayCalendar`, `MonthGrid` and `DateField` in the component list |
| `docs/phases/phase-06.md` | A waiting entry whose answer was lost may be saved already |
| `docs/phases/phase-07.md` | The four fields, the refund of a fixed cost, the three chips, and leaving fixed costs out of `recentUses` |
| `docs/phases/phase-11.md` | Names of archived people and categories in old expenses; showing the exact dates of a month |
| `docs/agent-notes.md` | The note on archived rows is answered. drizzle-kit's rebuild fails when a new column is added in the same step |
