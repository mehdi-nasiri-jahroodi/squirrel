# Screen designs

These pictures show the layout and look of the app. The owner approved everything up to "Later drawings". Names and amounts are invented. Rules and color tokens are in `docs/plan.md`, section "Brand and budget alerts"; if a picture and a rule differ, the rule is correct. The pictures still show the first light colors, with a warm page; the current ones are in the plan. The words come from `GLOSSARY.md`: some pictures still say "until savings", which is now "safe to spend", or "left over", which is now "left".

The style follows Material 3 Expressive, in the project's own indigo colors. Phone and web are one responsive app. Every picture has a light and a dark theme; where only light is linked, dark uses the same layout with the dark tokens.

## File names

Every name is built the same way: screen, state if there is one, device, theme. Example: `month-first-use-web-dark.png`.

- **Device:** `phone` or `web`.
- **Theme:** `light`, `dark`, or `both` when one picture shows the two themes together.
- **HTML files** use the same names without the theme, because one file has both. Example: `month-first-use-web.html`.

## HTML reference

The `html/` folder holds most of these screens as plain HTML, for exact sizes, spacing and colors. Open a file in a browser; to see dark, change `data-t="light"` to `dark` in its first lines. It is a visual reference only: fixed width, inline styles, no behavior. Build the real screens with the project's own components and tokens, and do not copy this code into the app.

| Screen | Files in `html/` |
| --- | --- |
| Month | `month-complete-web`, `month-no-savings-web`, `month-first-use-web`, `month-complete-phone`, `month-complete-details-phone`, `month-first-use-phone` |
| Expenses | `expenses-web`, `expenses-phone` |
| Add expense | `add-expense-web`, `add-expense-phone`, `add-expense-details-phone`, `add-expense-category-phone` |
| Month and day pickers | `month-picker-web`, `month-picker-phone`, `expenses-calendar-web`, `expenses-calendar-phone` |
| Recurring | `recurring-web`, `recurring-phone`, `recurring-add-income-phone`, `recurring-add-cost-phone`, `recurring-scheduled-phone`, `recurring-edit-web`, `recurring-edit-phone` |
| Sign in and invite | `sign-in-web`, `sign-in-phone`, `invite-accept-phone`, `invite-ended-phone`, `invite-send-phone` |
| Homes and people | `homes-closed-phone`, `homes-phone`, `homes-web`, `people-phone`, `invite-someone-phone`, `invite-open-phone`, `invite-join-phone` |
| Household setup | `household-setup-web`, `household-setup-phone` |
| Budgets | `budgets-web`, `budgets-phone`, `budgets-savings-target-phone` |
| Report | `report-6-months-web`, `report-year-web`, `report-custom-web`, `report-across-years-web`, `report-12-months-across-years-web`, `report-several-years-web`, `report-trend-web`, `report-ranking-web`, `report-6-months-phone`, `report-trend-phone`, `report-ranking-phone`, `report-period-phone`, `report-custom-phone` |
| Settings | `settings-web`, `settings-phone` |
| Categories | `categories-web`, `categories-phone`, `categories-add-phone`, `categories-own-phone` |

The HTML uses short names from an earlier draft for some tokens: `--primary` is brand, `--accent` is brand-text, `--pc` is brand-tint, `--on-pc` is on-brand-tint, `--surface` is page, `--c` is surface, `--high` is surface-high, `--on` is text, `--var` is text-muted, `--warn` is status-warning, `--over` is status-over and `--sav` is savings.

## Icons, all phases

[All icons](images/icons-light.png) the app uses or is likely to need, each with its use and its name in the package. The rules are in "Icons" in [phase-02.md](../phases/phase-02.md).

## Month (home), Phase 9

| Situation | Web | Phone |
| --- | --- | --- |
| First use, nothing set up | [light](images/month-first-use-web-light.png), [dark](images/month-first-use-web-dark.png) | [light and dark](images/month-first-use-phone-both.png) |
| Budgets and savings target missing | [light](images/month-no-budgets-web-light.png) | Not drawn |
| Savings target missing | [light](images/month-no-savings-web-light.png) | Not drawn |
| Everything set up | [light](images/month-complete-web-light.png), [dark](images/month-complete-web-dark.png) | [closed and open, light and dark](images/month-complete-phone-both.png) |
| Before and after using savings | [indigo panel](images/month-savings-states-web-light.png) | Same colors on the card |
| The bar with small and large amounts | [five examples](images/month-bar-amounts-web-light.png) | Same |

**First use.** The indigo panel asks "What comes in each month?" and has one button, "Add income". Beside it, or below it on a phone, "Set up at your own pace" lists fixed costs, first expense, budgets and savings target. Budgets and savings target are marked optional. No step blocks another.

**Later.** Steps that are still open stay on the page under "Still to set up", as described in "Month screen without data" in the plan.

**On a phone,** tapping the indigo card opens the calculation and the chart. The navigation bar contains the add button. **On the web,** the chart is always visible, navigation is at the top, and members, categories and settings are under the profile icon.

## Expenses, Phase 5

Web: [light](images/expenses-web-light.png), [dark](images/expenses-web-dark.png). A table with date, category, note, paid by, for whom and amount. The tinted row adds an expense; it stands below the column titles, not above them as in the pictures. The phone version is under "Later drawings".

Different from the pictures, in the first built version of 2027-01-02:

- **The category stands before the note.** In the pictures it is the other way round. The owner decided this on 2027-01-02.
- **The note is not a title.** Its column is called "Shop or note" and is not bold. The category is bold and has its icon, because it names the row in the list too.
- **The button of the first row is light.** In the pictures it is filled, which would compete with "Add expense" at the top.
- **The fields of the first row have a surface of their own,** so it can be seen that each can be changed. An empty category says "Choose", because "Category" stands above it.
- **An empty month** has no button of its own, because the first row is there.

Not drawn: a field that is missing or refused, with its words below it; the hint "For money back, use "Add expense"." after a pasted minus; the locked row after a lost answer, with "Clear row" and "Try again"; an empty month and "No expenses found" below the first row; and long names and notes, which wrap in the rows and are cut before the arrow in a field. Error texts in the tinted row are indigo with their icon, because red cannot be read there; the edge of the field is red.

## Add expense, Phase 5

Phone: [light](images/add-expense-phone-light.png), [dark](images/add-expense-phone-dark.png). Web: [light](images/add-expense-web-light.png), [dark](images/add-expense-web-dark.png).

Speed is the goal: type an amount, choose a category, save. Nothing else is required.

- **Opens ready to type,** with the phone's own number keyboard. The drawn keyboard is only a stand-in.
- **Categories** show the four used most, then "More". "More" opens all of them at once, in two columns on a phone and three on the web, so the 14 starting categories fit without scrolling. About 20 fit on a phone; a household that adds more can scroll, with the most used first. A category chosen there gets its own button beside the four, and "More" stays as it is; the pictures still show it in place of the word "More". Pictures: phone [light](images/add-expense-category-phone-light.png), [dark](images/add-expense-category-phone-dark.png); web [light](images/add-expense-category-web-light.png), [dark](images/add-expense-category-web-dark.png).
- **"More" on a phone** is as wide as the form, in its own row below the four categories. The owner decided this after the pictures, which show it beside "Car". On the web it stays beside the others.
- **Filled in automatically:** date is today, paid by is the signed-in person, for whom is everyone. They stay visible and can be changed before saving.
- **Optional:** shop or note, and refund.
- **Save** can always be pressed. If the amount or the category is missing, it says so and puts the focus there. The owner decided this after the pictures.
- **After saving,** a short message confirms it and offers "Undo". From Phase 9 it also says how much is left in that category, if it has a budget.
- **On the web** it opens as a window over the page. "Save and add another" keeps the window open for the next expense.

Different from the pictures, in the first built version of 2027-01-02:

- An empty amount shows 0.00.
- A chosen category has a light fill, a border and a check mark. In the pictures it is filled like "Save". The owner decided this after the pictures, for every `Chip`.
- On a phone, "Save" is always at the lower edge of what is visible, above the keyboard. Each detail has its label above its value, like every field of the app.
- On the web, "More" opens a dialog with a title, not a panel below the button. The note has its label above it.

Not drawn: the hint about thousands under the amount, a refused amount, a clear refusal, the name of the home under the title, and the locked form after a lost answer. That one is grey, says above the fields that nobody knows yet whether the expense was saved, and has "Close" and "Try again".

Also not drawn, in the built version of step 6. The owner saw the first version on 2027-01-02 and changed the words and cards for a change by someone else:

- **Editing:** the same form with the title "Edit expense" and all details open. "Add refund" and "Delete" are text buttons between the fields and "Save", so only "Save" looks like the main action.
- **Refund:** the same form with the title "Add refund", filled in, with the switch on.
- **Someone else changed it:** two cards, "Saved now" and "Your change", with only the values that differ; side by side on the web and below each other on a phone. They take the place of the fields.
- **Someone else changed it before it was deleted:** one card, "Saved now", with the whole expense and a small "was €34.20" under a changed value.
- **Someone else deleted it:** only the message and "Close".
- **A lost answer:** the locked form as above. For "Undo", a message with "Try again".

## Choosing a month, a day or a period

Each page offers only what it needs. The month name is the button in the first two.

| Page | What can be chosen | Pictures | Phase |
| --- | --- | --- | --- |
| Month | A month and year. No days, because "left" and budgets belong to a whole month | [web](images/month-picker-web-both.png), [phone](images/month-picker-phone-both.png) | 9 |
| Expenses | A month, or one day | [web](images/expenses-calendar-web-both.png), [phone](images/expenses-calendar-phone-both.png), [after choosing a day](images/expenses-one-day-web-light.png) | 5 |
| Report | A period of months, or any two dates | Under "Report" | 10 |

- **On the web,** the arrows beside the month name still move one month at a time. Beside a day, they move one day.
- **Choosing a day in Expenses** shows only that day and its total. One button returns to the whole month.
- **A dot** marks days with expenses, and today has an outline.
- **"Go to this month"** or **"Go to today"** returns to the present.
- If the household's month does not start on day 1, the day calendar shows the dates of that budget month.
- The month grid is built once and shared. Expenses adds the days; Month adds the amounts.

Different from the pictures, in the first built version of Expenses:

- "Show all of January" is a light button without a check mark, so only "Add expense" looks like the main action.
- The words beside the total of a day are "Total spent on Friday 15 January".
- "Go to today" is there on the web too. On a phone, the sheet has a title.

- The filter is called "For whom", as in the form, and not "For".

Also not drawn:

- **A chosen filter:** "Category: Groceries" with a light fill, a border and a check mark. On the web it opens its menu again, and "Clear filters" follows after the last one. On a phone it stands beside "Filter", and a tap removes it.
- **The filter panel on a phone:** three fields. The first choice is "All expenses", and for "Paid by" it is "Anyone". Below them is the button "Show 2 expenses".
- **Search on a phone:** the button opens a field below the filters and becomes "Close search".
- **With a filter or search:** "2 of 19 expenses" below "Total spent in January".
- **Nothing found:** "No expenses found" with one button that clears what is active.
- **A day on a phone.** It has the title "15 January", and no heading above the rows, because the title and the total name the day already.

**On the month page, the picker takes the place of the indigo panel.** Nothing opens on top of the page.

- Tapping the month name switches the panel to the twelve months, with a short fade. On the web the panel keeps its size; on a phone it grows a little. With reduced motion, it changes at once.
- Each month shows what was left at its end. The current month shows what is left so far. A month without income shows only its name.
- Months still to come are fainter and show only their name. They can be opened, for example to see planned fixed costs.
- The chosen month is white. The arrows change the year.
- Choosing a month, "Go to this month", the close button or Escape brings the panel back.
- The pictures use September 2027, so that several months have amounts.

## Recurring, Phases 7 to 9

Fixed costs and fixed income share one page, called "Recurring". The page: [phone](images/recurring-phone-both.png), [web](images/recurring-web-both.png). Adding: [income](images/recurring-add-income-phone-both.png), [cost](images/recurring-add-cost-phone-both.png). On the web, adding opens as a dialog.

- **One switch decides the type** when adding: Income or Cost. The fields below follow it: income has "Received by"; a cost has category, day, "Paid by" and "For whom". The type cannot be changed after saving.
- **"Left after recurring"** at the top is monthly income minus monthly costs. Yearly costs are not included.
- Until Phase 9 the page shows only costs, without the switch and the summary.

Editing on a phone: [light](images/recurring-edit-phone-light.png), [dark](images/recurring-edit-phone-dark.png); on the web: [light](images/recurring-edit-web-light.png), [dark](images/recurring-edit-web-dark.png). In the example, today is in April 2027 and the rent goes from 900 to 950.

- **The list** shows income first, then costs, each with its monthly total. Yearly costs are listed but not part of the monthly total. A scheduled change appears under the current amount.
- **Editing** happens on one screen: the new amount, when it changes, and what will change.
- **When it changes:** next month is chosen by default, then this month, or another month that can be earlier or later.
- **What will change** updates at once. Months edited by hand are listed as not changed.
- **The save button says what it does,** such as "Save, from May" or "Save, change 2 months".

## Later drawings

The screens below were drawn after the ones above, in the same style. The owner had not reviewed them one by one when this file was written, so show the first built version and ask before finishing. Each picture has light and dark together.

### Sign in, Phase 3

[Phone](images/sign-in-phone-both.png), [web](images/sign-in-web-both.png). One button, "Continue with Google". The "G" and the logo are placeholders: use Google's official button, and the logo is not designed yet.

### Household setup, Phase 3

[Phone](images/household-setup-phone-both.png), [web](images/household-setup-web-both.png). One screen after the first sign-in: name, currency, time zone and members. The time zone is filled in from the device. Sam and Mia are members without a login; the owner can invite adults later. The note about the currency is true until Phase 12.

### Homes and invites, Phase 4

Drawn on 2027-01-01 for several homes, in the current colors. The rules are in [phase-04.md](../phases/phase-04.md).

- **Switching homes:** phone [closed](images/homes-closed-phone-both.png) and [open](images/homes-phone-both.png), [web](images/homes-web-both.png). The name of the home stands above the page title on a phone and at the start of the top bar on the web.
- **People:** [phone](images/people-phone-both.png). Replaces the Members page behind the older picture below.
- **Inviting someone new:** [phone](images/invite-someone-phone-both.png). Then the link appears as in the next picture.
- **The link:** [phone](images/invite-send-phone-both.png). Share or copy it. On the web it is a dialog. The address in the picture is an example. The real link has its secret after a `#`.
- **An open invite:** [phone](images/invite-open-phone-both.png). A new link, or cancel.
- **Receiving, not signed in:** [phone](images/invite-accept-phone-both.png). Says who invited, to which home, and as whom. Ways to sign in with email are added below Google. On the web it uses the sign-in layout.
- **Receiving, signed in:** [phone](images/invite-join-phone-both.png).
- **Ended or used link:** [phone](images/invite-ended-phone-both.png). The built page does not name the inviter.

### Expenses on a phone, Phase 5

[Phone](images/expenses-phone-both.png). Rows grouped by day, with a total for each day. The title of a row is always the category, and the second line is who paid and the note, such as "Sam, Lunch". The owner decided this after the pictures, which show the note as the title, also in "Switching homes". "Filter" opens category, paid by and for whom. The search button replaces the profile button. "Waiting" marks an entry not sent yet and comes in Phase 6. The same list is used in a wider window below 1024 px. For a month of another year, the title on a phone is short, such as "Dec 2026".

### Budgets and savings target, Phase 9

- **Budgets:** [phone](images/budgets-phone-both.png), [web](images/budgets-web-both.png). On the web, amounts are edited in place. A change applies from the month shown and stays until changed.
- **Does it fit?** Income, minus fixed costs, minus savings target, is what is available for everyday costs. Below it, the sum of the budgets and what is not assigned. If it is negative, it says so and still allows saving.
- **Changing the savings target:** [phone](images/budgets-savings-target-phone-both.png). Choose every month or only this month; the lower part shows the result.

### Report, Phase 10

Web: [last 6 months](images/report-6-months-web-both.png), [a full year](images/report-year-web-both.png), [custom period](images/report-custom-web-both.png), [six months across two years](images/report-across-years-web-both.png), [12 months across two years](images/report-12-months-across-years-web-both.png), [several years](images/report-several-years-web-both.png). Charts on the web: [trend](images/report-trend-web-both.png), [ranking](images/report-ranking-web-both.png); the others show months. Phone: [months](images/report-6-months-phone-both.png), [trend](images/report-trend-phone-both.png), [ranking](images/report-ranking-phone-both.png), [choosing a period](images/report-period-phone-both.png), [custom period](images/report-custom-phone-both.png).

- **The period is chosen first:** a row of buttons on the web, one button that opens a list on a phone. It opens on the last 6 months.
- **Three buttons change the chart:** Months, Trend and Ranking. The rules are in "Report charts" in the plan. In Trend, choosing a category in the chart or the table highlights it. On a phone, Ranking puts the bars inside the list.
- **The current month** has a dashed outline and the words "so far". The rules are in "Report periods" in the plan.
- **On the web,** the table has one column a month, under the bar of that month. **On a phone,** a list by category; choosing one shows its months.
- When a period crosses a year, the headings and the highest and lowest month include the year. With 12 columns the short form "Jan ’28" is enough. A period longer than 12 months has one column a year.
- In Months, everyday costs are indigo and fixed costs are light. The highest and lowest month are named above the chart, not colored. Red and amber are not used here.
- "Filter" holds category and who paid. CSV exports the period and filters shown.
- In the 6-month pictures today is 16 December 2027. The year picture shows a finished year.

### More and Settings, Phase 11

- **Phone:** ["More"](images/settings-phone-both.png) holds Recurring, Report, members, categories, household settings and personal settings, with "Sign out" at the end. It opens as a panel from the bottom, not as a page as in the picture: Recurring and Report are two large buttons, the others are rows below. The owner decided this after the pictures. The sample is in `apps/web/src/dev/layout/sample-page.tsx`.
- **Web:** [Settings](images/settings-web-both.png), opened from the profile icon.
- "Only for you" changes nothing for other members.
- "Export data" is not in the pictures. It is the last row under "Our home", on both.

### Categories, Phase 11

Web: [list and suggestions on one page](images/categories-web-both.png). Phone: [list](images/categories-phone-both.png), [adding](images/categories-add-phone-both.png), [creating your own](images/categories-own-phone-both.png). Opened from Settings on the web and from "More" on a phone. The rules are in "Suggested categories" in the plan.

- **Adding a suggestion takes one tap.** The plus becomes a check, the category appears in the list, just above "Other", and a short message offers "Undo". The suggestion is gone the next time the page opens. In the pictures, Clothes has just been added.
- **Create your own** asks for a name and an icon. On the web it opens as a dialog with the same content.
- **Editing** uses the same form, with the name and icon filled in, plus "Hide category". Hidden categories are listed at the end of the page under "Hidden", with "Show again".
- **Order:** drag by the dots. The edit form also has "Move up" and "Move down", for keyboard and screen reader. Ask before adding a library for dragging.
- The order is used in lists. Add expense still shows the four most used first.

## Not drawn

The medium-width layout, the logo, and the web versions of People and the invite screens of Phase 4. Error, loading and empty states follow the components from Phase 2.
