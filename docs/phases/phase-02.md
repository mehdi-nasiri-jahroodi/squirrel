# Phase 2: Design system

**Status:** in progress.

## Progress

Last updated: 2026-12-31.

- **Done:** step 1, foundation. Step 2, actions and inputs. Step 3, overlays. Step 4, lists and data. Step 5, progress and feedback. Step 6, frame and forms.
- **Next step:** the owner opens the kitchen sink on a real phone.

**Goal:** every base component exists once, in the look of the app, before any feature screen is built.

The app gets its look: the indigo palette in light and dark, type, spacing and the base components. English texts move into a translation file, and layouts also work right to left. A developer-only kitchen sink page shows every color and component in one place.

**Read first:** `AGENTS.md`, `docs/coding-standards.md`, and in `docs/plan.md` the sections "Phase 2: Design system" and "Brand and budget alerts".

**Needs:** Phase 1 complete.

**Design:** Tokens, type, shapes, navigation and components are decided in "Look and layout" in `docs/plan.md`, with pictures in `docs/design/README.md`. Material 3 Expressive is the reference for anything not decided there.

## What this phase delivers

1. **Tokens.** Colors for light and dark, type and corners in one CSS file, and Roboto Flex.
2. **Texts and direction.** English texts in `en.json`, type-checked keys, and the direction set once.
3. **The kitchen sink.** One page for development with every component in every state.
4. **The base components** in "Component list" below: 45 of them.
5. **One form setup** in `apps/web`, with a sample form in the kitchen sink.
6. **The app frame:** bottom bar on a phone, top bar on the web.
7. **New checks:** no left or right classes, and browser tests of the kitchen sink.

## Not in this phase

Real screens, sign-in, the API client package, calendars and charts, saving the theme choice, a second language, the logo, and offline use. The public page keeps its short status text, in the new look.

## Steps

Each step is one pull request and ends with something to look at in the kitchen sink.

| Step | Contains | The owner checks |
| --- | --- | --- |
| 1. Foundation | Tokens, font, texts, `Icon`, kitchen sink with its switches, new checks | Colors and type in light and dark |
| 2. Actions and inputs | 4 actions, 9 inputs (`FieldGroup` came with step 6) | Typing, choosing, errors, keyboard |
| 3. Overlays | `Card` and 7 overlays | Dialog on the web, sheet and full screen on a phone |
| 4. Lists and data | The other 10 of "Lists and data" | Rows, table, amounts |
| 5. Progress and feedback | 7 components | The wavy bar beside the drawing |
| 6. Frame and forms | 5 layout components, form setup, sample form in a dialog | The sample form on phone and web |

Step 1 comes first because it proves the parts that can fail: Tailwind with Bun and Cloudflare's Vite plugin, icons from SVG files, and browser tests of a page that is not in the live build. If one fails, stop and tell the owner before building components.

## How it is built

**Tokens**

- `packages/tokens/theme.css` is the only place with color codes. It uses Tailwind's [`@theme`](https://tailwindcss.com/docs/theme), so `--color-brand` gives `bg-brand` and `text-brand`.
- Tailwind's own colors, type sizes and corners are switched off, so `bg-red-500` does nothing. Its spacing and screen widths stay, because they already fit; blocking other sizes would also block widths such as `w-72`.
- Each color is written once as `light-dark(light, dark)`. Dark follows the device. `data-theme="light"` or `"dark"` on the page overrides it; the setting for it comes in Phase 11.
- The drawings show the look, not exact sizes. They use many close ones, such as 15, 16 and 17 px. Text sizes and corners are only these. Spacing and heights are a guide:

| Token | Values in px |
| --- | --- |
| Type | 10, 12, 14, 16, 18, 20, 24, 30, 36, 44, 72 |
| Corners | 6, 14, 20, 28, 36, and fully round; 24 for a chosen chip, which is half its height |
| Spacing | 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64 |
| Height of buttons, fields and rows | 44, 48, 56, 64; a row grows with its text |
| Icons | 20, 24, 32, 48 |

- **Spacing and heights** are not blocked by a tool. Use the listed sizes for padding, gaps and controls. Other sizes are fine for the width of a panel or a picture.
- **10 px text** is only for very short extra labels, such as a badge. Never for amounts, errors or anything a person must read to continue.
- **Screen widths:** phone below 768 px, one column with the top bar from 768 px (`md`), two columns from 1024 px (`lg`). Use only `md` and `lg`.
- **Font:** the file of `@fontsource-variable/roboto-flex` with weight and width, about 62 KB for English. It is served from our own address, not from Google.

**Colors that need care**

The usual limit for normal text is a contrast of 4.5. In light, red text is used only on `page` and `surface`, and muted and amber text not on `brand-tint`. Everything else passes. A test in `packages/tokens` checks the allowed pairs.

**Texts**

- `packages/i18n` holds i18next and `locales/en.json`. A wrong key fails the type check.
- Components receive their texts from outside. Only words that are always the same, such as "Close", come from `en.json` inside `packages/ui`.
- Amounts are shown with `formatMoney`. `AmountInput` handles only text; the form reads it with `readAmount`.

**The kitchen sink**

- It is in `apps/web/src/dev/` and is loaded only in development, so its code is not in the live build. On the live site, the address shows the normal page.
- A menu shows one group of components at a time, and `#all` shows everything, which the browser tests use. Every component has its own address, such as `#inputs/select`. The switches for theme and direction are at the top.
- `apps/web/src/dev/groups.ts` lists all groups and components. A new component is one new line there.
- No router is added for this one address. It is chosen in Phase 3, with the first real pages. Links in `AppFrame` are passed in from outside, so any router fits.

**Overlays**

- Dialog, sheet and full screen share one frame, `OverlayFrame`, and differ only in its classes. So a form keeps what was typed when a phone is turned and the shape changes.
- The app opens and closes them with `isOpen` and `onClose`. The focus goes back to where it was.
- Each open one has its own entry in the browser history, so the back button closes only the newest. The router of Phase 3 must keep `history.state.overlayDepth`; `apps/web/e2e/overlays.test.ts` tests this.
- `actions` stay in view while the content scrolls. A save button there belongs to its form through the `form` attribute.
- A full screen panel takes its place and height from `visualViewport`, so its `actions` stay above the keyboard of a phone.
- `Popover` and `Menu` close with a tap outside or Escape, not with the back button.

**Lists and data**

- Rows are surfaces with shared corners on the web too. The owner chose this after the pictures, which show thin lines there.
- `ListGroup` gives its rows or fields their corners: small inside, large at both ends. It does this with the classes `joined-group` and `joined-corners`, which `RadioGroup` and `Select` use too. Fields side by side stand in a `FieldRow` inside it. It is one row with the class `joined-row` in a wide window, and its fields are rows of their own on a phone.
- `ListRow` is a button when it has `onClick`. A row that leads to another page becomes a link in Phase 3, with the router.
- `Table` does not sort: it shows the order and asks for another one. It is for the web; on a phone, lists are used.
- Secondary text directly on a colored `Card` uses the class `muted`, which takes the color of the other text there. A component with its own surface sets its own text color, so it can stand on any card.

**Progress and feedback**

- `WavyBar` knows only values and colors. Which part is savings is decided by the month panel in Phase 9. It is made for the indigo card.
- `ToastProvider` stands once around the app, and `useToast` shows a message. A new message replaces the one before. It stays 8 seconds, and longer while the pointer or the focus is on it. F8 moves the focus to it, also from an open dialog, and closing it brings the focus back.
- The first loading of a page shows `Skeleton`, a failed one `ErrorState`, a list without entries `EmptyState`.
- **Decide with the first loading hook:** TanStack Query sets a failed query without data back to pending on a retry. A screen that then shows `Skeleton` would remove the "Try again" button and its focus.

**Frame and forms**

- `AppFrame` takes a `TopBar` and a `BottomBar` from outside and shows the one that fits the window. Both take the link component of the router as `Link`.
- An entry of `BottomBar` is a link, or a button that opens a panel, such as "More". It is marked while one of the pages in its panel is open.
- Below 1024 px, the links of `TopBar` move into a row of their own.
- `PageHeader` has the only `h1` of a page. Its title can be a button, such as the month name. With `titleMenu`, something opens beside it, such as the list of homes.
- `SplitLayout` has two kinds: `page` for the month, `full_screen` for signing in.
- The kitchen sink shows the frame in frames of its own, from `/dev/kitchen-sink/page`, because it needs a whole window. That address is for development only too.
- The form setup is in `apps/web/src/shared/form/`. A form uses `useAppForm` with `validationLogic: checkOnSave` and its Zod schema in `validators.onDynamic`. The example is `apps/web/src/dev/layout/expense-form.tsx`.
- A form shows no error before the first try to save. Then the first field with an error gets the focus, and an error leaves as soon as it is corrected.
- The message of a Zod rule is a name such as `"too_long" satisfies FormError`, with its text under `form` in `en.json`. A new name is added in `form-error.ts`.
- A choice without a field of its own, such as chips, stands in `field.Group`, which shows its error and takes the focus.
- `isLocked` of `Form` locks everything inside at once. A field looks locked by itself, with `in-disabled` or `disabled` classes.
- What belongs to no field stands above the fields: a rule about several fields, and a failed save. `onSubmit` throws when saving fails, and `Form` says so. Texts for expected answers of the API, such as `edit_conflict`, come with the first form that saves, in Phase 3.
- `useOpening` gives each opening of a form its own key. So it starts empty, and a slow save closes only its own form. If a save fails after its form was closed, a message says so.
- A wrong field name fails the type check. A wrong kind of field, such as a switch on a text, does not; it throws as soon as the form is shown. An option of a `Select` that the schema does not know is refused when saving.
- TanStack Form checks the values but passes them on as typed, so `onSubmit` reads them with the schema: `schema.parse(value)`.

- **For the router of Phase 3:** a panel that closes takes its own step back in the browser history. In a trial, choosing a page in "More" worked with TanStack Router. With React Router, a page that loads first stayed closed, because the step back came before the new address. Test this with a slow page.

**Tests**

- Components are tested in a real browser with Playwright, which the project already has, on the kitchen sink. A click or a key press is tested where it can break: focus, Escape, arrow keys, disabled and loading.
- [`@axe-core/playwright`](https://www.npmjs.com/package/@axe-core/playwright) looks for accessibility mistakes in light, dark and right to left.
- No comparison of pictures: small differences between computers make such tests fail without a reason. The owner compares with the drawings.

## New packages

All are free and open source.

| Package | Used in | For |
| --- | --- | --- |
| `tailwindcss`, `@tailwindcss/vite` | `apps/web` | Styles |
| `radix-ui` | `packages/ui` | Behavior of overlays and inputs |
| `@material-symbols/svg-500`, `vite-plugin-svgr` | `packages/ui`, `apps/web` | Icons |
| `@fontsource-variable/roboto-flex` | `packages/tokens` | Font |
| `i18next`, `react-i18next` | `packages/i18n` | Texts |
| `@tanstack/react-form` | `apps/web` | Forms |
| `zod` | `apps/web`, already in `packages/schemas` | Rules of a form |
| `@axe-core/playwright` | `apps/web`, tests only | Accessibility check |

## Rules for every component

- It lives in `packages/ui` and follows "Reuse before creating" in `AGENTS.md`.
- It takes its content and texts from outside and knows nothing about expenses, budgets or the API.
- It uses tokens only, and works in light, dark and right to left.
- It works with a keyboard and a screen reader, and has touch targets of at least 44 px.
- The kitchen sink shows it in every state it has: normal, chosen, disabled, loading and error. Hover, focus and pressed are seen by using it.
- It takes no `className`. A new look is a new option of the component.

## Component list

Taken from a review of all screens in `docs/design/`. "Seen in" names one or two examples, not every use.

### Actions

| Component | Variants | Seen in |
| --- | --- | --- |
| `Button` | Filled, tonal, outlined, text, on brand, destructive; with icon; full width; loading | Save, Add expense, Continue with Google |
| `TextLink` | A link between words | Create an account |
| `IconButton` | Plain, neutral, tonal, filled | Close, month arrows, profile, copy link |
| `Chip` | A chosen one has a light fill and a border, so only a filled `Button` looks like the main action. Choice, filter, opens a menu, removable, add with one tap | Categories, expense filters, "Show all of January", suggested categories |
| `SegmentedControl` | Two or more options, with or without icons | Income or Cost, theme, report charts |

### Inputs

| Component | Variants | Seen in |
| --- | --- | --- |
| `Field` | Label, help text, error; wraps every input below; large, and small without a visible label for a table | All forms |
| `TextField` | One line, several lines; text, email, password with a button to show it | Home name, shop or note, signing in |
| `FieldRow` | Two or three fields beside each other in a wide window | Date, paid by and for whom |
| `AmountInput` | Large, and small inside a row; the placeholder comes from outside; `hint` explains something at the moment it happens | Add expense, budgets on the web |
| `SearchField` | With clear button | Expenses |
| `Select` | Menu on the web, bottom sheet on a phone | Paid by, currency, time zone |
| `OptionGrid` | Two or three columns, with icons; `onDone` after a tap or Enter, not after an arrow key | All categories |
| `RadioGroup` | Rows with title, help text and value | When does it change?, report period |
| `FieldGroup` | Error text and focus for a choice made of chips | Add expense |
| `Switch` | On, off | Refund |
| `PickerField` | Shows a value and opens a picker | Date, starts, ends |
| `CopyField` | Shows a link or code, with a button to copy it | Invite link |

### Surfaces and overlays

| Component | Variants | Seen in |
| --- | --- | --- |
| `Card` | Brand, tint, neutral | Month panel, savings target, report total |
| `Dialog` | Small, wide; title, content, actions | Add expense and edit rent on the web |
| `BottomSheet` | Content height, nearly full height | Category list, invite, calendar |
| `FullScreenPanel` | Title, close, content, fixed action | Add expense on a phone |
| `ResponsiveOverlay` | Chooses one of the three above by screen width | Adding and editing |
| `ConfirmDialog` | Normal, destructive; built from `Dialog` | Cancel invite |
| `Popover` | Placed beside its button | Calendar on the web |
| `ResponsivePopover` | `Popover` on the web, small or wide, `BottomSheet` on a phone | List of homes, calendar of Expenses |
| `Menu` | List of options under a button | Filters, profile |

### Lists and data

| Component | Variants | Seen in |
| --- | --- | --- |
| `ListGroup` | Grouped rows, grouped fields | Expenses, recurring, settings |
| `ListRow` | Icon, title, help text, value, action, arrow or check | Same |
| `Table` | Sort, sticky first column, total row; `entry` for a tinted first row, `width` for fixed columns, `onOpenRow` for rows that open | Expenses, report |
| `SummaryList` | Label and value, with a total | Calculation, "Does it fit?", two versions of an expense |
| `Stat` | Label and large value | Income, fixed, everyday |
| `Amount` | Sizes, minus sign, digits of equal width | Everywhere |
| `SectionHeader` | Title, value or action | Budgets, Latest |
| `Avatar` | Letter | Members |
| `IconBadge` | Tint, neutral | Setup steps |
| `Badge` | Short word | Waiting |
| `Icon` | Takes a name; plain or filled; four sizes | Everywhere |

### Progress and feedback

| Component | Variants | Seen in |
| --- | --- | --- |
| `ProgressBar` | Normal, warning, over; optional mark | Budgets with "today" mark, ranking |
| `WavyBar` | Several parts, the first one wavy | Month panel |
| `Toast` | Message, optional action | Saved, with "Undo" |
| `Banner` | Icon, title, text, optional action and close | Spending fast, still to set up |
| `EmptyState` | Title, text, action | Lists without entries |
| `ErrorState` | Text, try again | Failed loading |
| `Skeleton` | Row, card | Loading |

### Navigation and layout

| Component | Variants | Seen in |
| --- | --- | --- |
| `AppFrame` | Bottom bar on a phone, top bar on the web | Every page after sign-in |
| `BottomBar` | Items and add button | Phone |
| `TopBar` | Items, main action, profile | Web |
| `PageHeader` | Title, optional back, menu arrow and actions | Every page |
| `SplitLayout` | Colored panel beside or above the content | Month, sign in |

### Base components built in a later phase

They also belong in `packages/ui`, but are built when a screen first needs them.

| Component | Phase | Notes |
| --- | --- | --- |
| `MonthGrid` | 5, built | Twelve months with arrows for the year. A month that cannot be opened is disabled. Phase 9 adds a second line for amounts |
| `DayCalendar` | 5, built | One day; optional dots; a month with arrows, or exactly the days of a budget month |
| `DateField` | 5, built | `PickerField` that opens `DayCalendar` beside it on the web and in a sheet on a phone |
| `LineChart` | 9 | Highlighted line, comparison line, colored zone |
| `BarChart` | 10 | Stacked columns; dashed outline for a running month |
| `RangeCalendar` | 10 | Two dates; shares its days with `DayCalendar` |

## Not base components

These know about the app, so they stay with their feature in `apps/web` and are assembled from the list above.

| Component | Built from |
| --- | --- |
| Expense form, recurring form, savings target form | Shared form setup, fields, `AmountInput`, `Button` |
| Categories editor | `ListRow`, `Chip`, `OptionGrid`, `TextField`, `ResponsiveOverlay` |
| Category picker | `Chip`, `OptionGrid`, `ResponsiveOverlay` |
| Member picker | `Select`, `Avatar` |
| Month panel | `Card`, `Amount`, `WavyBar`, `Stat`, `LineChart` |
| Month picker on the month page | `Card`, `MonthGrid`, `IconButton`, `Button` |
| Budget row | `Icon`, `Amount`, `ProgressBar` |
| Setup steps | `ListRow`, `IconBadge`, `Banner` |
| Report table and charts | `Table`, `BarChart`, `LineChart`, `ProgressBar` |

A form is content only: it never contains its own dialog. The same expense form is shown in a `Dialog` on the web and a `FullScreenPanel` on a phone.

## Libraries, decided

- **Forms: TanStack Form.** Its [form hook](https://tanstack.com/form/latest/docs/framework/react/guides/form-composition) registers our own fields once; every form then uses them, with type-checked field names. The Zod schemas from `packages/schemas` do the validation. The shared form setup is in `apps/web`, so `packages/ui` does not depend on it.
- **Behavior: [Radix](https://www.radix-ui.com/primitives).** It has no look of its own. It handles focus, keyboard and screen readers; our components add the design. Use it for dialog, confirm dialog, popover, menu, select, radio group, switch, segmented control and toast. Do not write this behavior by hand, and do not add another headless library.
- **Calendars: [React DayPicker](https://daypicker.dev/),** because Radix has none. It covers one day and a range of dates, and works right to left. It is installed as `@daypicker/react` since Phase 5, for `DayCalendar`. `MonthGrid` is our own.
- **Only `packages/ui` imports Radix and React DayPicker.** Screens import our components, so a library can be replaced in one place.
- **Bottom sheet:** Radix has none. Build it from the Radix dialog, placed at the bottom. It closes with a button, a tap outside, Escape and the back button. Swiping down to close is optional; ask before adding a library for it.
- **Table:** a normal HTML table with our design.
- **Icons: Material Symbols Rounded,** from [`@material-symbols/svg-500`](https://www.npmjs.com/package/@material-symbols/svg-500). See "Icons" below.
- **Size:** in a test in December 2026, the Radix parts above were about 60 KB compressed and React DayPicker about 21 KB. Load the calendars and the report only when they are opened.

## Icons

Web and Android use the same package, so both show the same icons. It follows Google's icon updates.

- **Nothing is copied by hand.** Each icon is imported from the installed package, for example `@material-symbols/svg-500/rounded/home.svg`, or `home-fill.svg` for the filled one.
- **One file in `packages/ui` lists the icons in use** and connects each name to its import. A new icon is one new line there. Never import the whole folder; only listed icons reach the app.
- **Screens use only `<Icon name="home" />`.** They never import an SVG or the package.
- **The filled version** is used for the page that is open in the navigation bar.
- **Color** comes from the text around the icon. An icon without words beside it needs a label for screen readers.
- **On the web,** `vite-plugin-svgr` turns the files into components. This was tested in a small Vite build in December 2026.
- **On Android,** `react-native-svg` and `react-native-svg-transformer` do the same in Phase 13. Only the conversion of one icon was tested, not a running app, so test this first in that phase.
- **Do not use** the font packages, such as `material-symbols`: the rounded font alone is about 5 MB.

Icons the app uses or is likely to need are in [one picture](../design/images/icons-light.png) with their use. This is a list to choose from: add an icon to the app only when a screen needs it, and use the same icon for the same meaning everywhere. If one is missing, take it from the same package and add it to this list.

| Use | Names |
| --- | --- |
| Navigation | `home`, `receipt_long`, `donut_small`, `more_horiz`, `add`, `person`, `arrow_back`, `chevron_left`, `chevron_right`, `arrow_drop_down`, `keyboard_arrow_down`, `keyboard_arrow_up`, `close` |
| Starting categories | `shopping_cart`, `restaurant`, `shopping_bag`, `directions_car`, `key`, `bolt`, `favorite`, `directions_bus`, `shield`, `pets`, `subscriptions`, `redeem`, `child_care`, `more_horiz` |
| Forms and actions | `calendar_today`, `group`, `edit_note`, `undo`, `tune`, `check`, `search`, `content_copy`, `share`, `download`, `edit`, `delete`, `sync`, `refresh`, `drag_indicator` |
| Recurring, budgets and report | `event_repeat`, `autorenew`, `event`, `south_west`, `north_east`, `payments`, `wifi`, `mobile`, `savings`, `speed`, `bar_chart`, `show_chart`, `sort` |
| Messages and states | `info`, `warning`, `error`, `check_circle`, `cloud_off`, `schedule`, `inbox`, `help` |
| Settings and members | `settings`, `category`, `language`, `currency_exchange`, `light_mode`, `dark_mode`, `contrast`, `person_add`, `mail`, `link`, `lock`, `logout`, `mobile_arrow_down`, `notifications` |
| Later phases | `photo_camera`, `image`, `document_scanner`, `fingerprint`, `credit_card`, `workspace_premium` |
| Suggested categories | `local_cafe`, `bakery_dining`, `local_bar`, `local_gas_station`, `local_parking`, `car_repair`, `train`, `directions_bike`, `local_taxi`, `flight`, `hotel`, `luggage`, `medication`, `stethoscope`, `dentistry`, `fitness_center`, `spa`, `content_cut`, `checkroom`, `chair`, `handyman`, `cleaning_services`, `yard`, `local_laundry_service`, `water_drop`, `local_fire_department`, `school`, `menu_book`, `toys`, `stroller`, `sports_esports`, `movie`, `music_note`, `tv`, `computer`, `celebration`, `volunteer_activism`, `account_balance`, `work`, `elderly` |

"Suggested categories" are offered when someone adds a category in Phase 11. The rules are in "Suggested categories" in `docs/plan.md`. For an own category, the person chooses from the icons of the starting and suggested categories.

## Right to left

The MVP is in English, but a right-to-left language such as Persian must be possible later without rebuilding a component.

- **Say start and end, never left and right.** Start is the side where reading begins: left in English, right in Persian.

| Use | Instead of |
| --- | --- |
| `ms-*`, `me-*` | `ml-*`, `mr-*` |
| `ps-*`, `pe-*` | `pl-*`, `pr-*` |
| `inset-s-*`, `inset-e-*` | `left-*`, `right-*` |
| `text-start`, `text-end` | `text-left`, `text-right` |
| `border-s`, `border-e` | `border-l`, `border-r` |
| `rounded-s-*`, `rounded-e-*` | `rounded-l-*`, `rounded-r-*` |

- **The direction is set once,** from the language: `dir` on the page, and the same value for Radix through its [Direction provider](https://www.radix-ui.com/primitives/docs/utilities/direction-provider) and for React DayPicker.
- **Icons that point along the text are mirrored,** such as back, next and the row arrow. Other icons are not.
- **Bars fill from the start side,** including the wavy bar and the "today" mark. Drawing code takes the direction as an input. Whether charts over time are mirrored too is decided with the first right-to-left language.
- **Amounts keep their own order.** Wrap them so that the minus sign, currency and digits do not get mixed with the text around them.
- **Dates and numbers** are formatted in `packages/i18n` for the language, never by joining text.
- **`bun run verify` fails** when a left or right class from the table is used.
- **The kitchen sink has a right-to-left switch,** and every component is checked with it before it is finished.

## The owner's part

- [ ] Look at each step in the kitchen sink, in light and dark, before its pull request is merged.
- [ ] Open the kitchen sink once on a real phone.

## Done when

- [ ] The kitchen sink shows all 45 components in every state they have.
- [ ] Every component works in light, dark and right to left, with a keyboard, and without a mistake found by axe.
- [x] The sample form shows errors, saves with Enter, and opens in a dialog on the web and full screen on a phone. It uses only our components.
- [x] A wrong text key fails the type check, and a left or right class fails `bun run verify`. Both were tried on purpose.
- [x] The code of the kitchen sink is not in the live build, and its address shows the normal page there.
- [x] No color code outside `packages/tokens`, and no Radix or icon import outside `packages/ui`.
- [x] The compressed size of the live page is measured and written here: about 116 KB JavaScript and 9 KB CSS, without the font (2026-12-31).
