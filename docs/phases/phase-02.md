# Phase 2: Design system

**Status:** outline only. Do not build from this file yet. The component list below is already prepared; the steps are not.

**Goal:** every base component exists once, in the look of the app, before any feature screen is built.

The app gets its look: the indigo palette in light and dark, type, spacing and the base components. English texts move into a translation file, and layouts also work right to left. A developer-only kitchen sink page shows every color and component in one place.

**Overview:** the section "Phase 2: Design system" in `docs/plan.md`.

**Design:** Tokens, type, shapes, navigation and components are decided in "Look and layout" in `docs/plan.md`, with pictures in `docs/design/README.md`. Material 3 Expressive is the reference for anything not decided there.

**Details:** to be written after Phase 1 is complete, based on the code that exists then and what was learned. Follow the format of `phase-01.md`, and let the owner approve it before building starts.

## Rules for every component

- It lives in `packages/ui` and follows "Reuse before creating" in `AGENTS.md`.
- It takes its content and texts from outside and knows nothing about expenses, budgets or the API.
- It uses tokens only, and works in light, dark and right to left.
- It works with a keyboard and a screen reader, and has touch targets of at least 44 px.
- The kitchen sink shows it in every state it has: normal, hover, focus, pressed, chosen, disabled, loading and error.

## Component list

Taken from a review of all screens in `docs/design/`. "Seen in" names one or two examples, not every use.

### Actions

| Component | Variants | Seen in |
| --- | --- | --- |
| `Button` | Filled, tonal, outlined, text, on brand; with icon; full width; loading | Save, Add expense, Continue with Google |
| `IconButton` | Plain, tonal, filled | Close, month arrows, profile, copy link |
| `Chip` | Choice, filter, opens a menu, removable, add with one tap | Categories, expense filters, "Show all of January", suggested categories |
| `SegmentedControl` | Two or more options, with or without icons | Income or Cost, theme, report charts |

### Inputs

| Component | Variants | Seen in |
| --- | --- | --- |
| `Field` | Label, help text, error; wraps every input below | All forms |
| `TextField` | One line, several lines | Home name, shop or note |
| `AmountInput` | Large, and small inside a row | Add expense, budgets on the web |
| `SearchField` | With clear button | Expenses |
| `Select` | Menu on the web, bottom sheet on a phone | Paid by, currency, time zone |
| `OptionGrid` | Two or three columns, with icons | All categories |
| `RadioGroup` | Rows with title, help text and value | When does it change?, report period |
| `Switch` | On, off | Refund |
| `PickerField` | Shows a value and opens a picker | Date, starts, ends |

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
| `Menu` | List of options under a button | Filters, profile |

### Lists and data

| Component | Variants | Seen in |
| --- | --- | --- |
| `ListGroup` | Grouped rows on a phone, thin lines on the web | Expenses, recurring, settings |
| `ListRow` | Icon, title, help text, value, action or arrow | Same |
| `Table` | Sort, sticky first column, total row, input row | Expenses, report |
| `SummaryList` | Label and value, with a total | Calculation, "Does it fit?" |
| `Stat` | Label and large value | Income, fixed, everyday |
| `Amount` | Sizes, minus sign, digits of equal width | Everywhere |
| `SectionHeader` | Title, value or action | Budgets, Latest |
| `Avatar` | Letter | Members |
| `IconBadge` | Tint, neutral | Setup steps |
| `Badge` | Short word | Waiting |
| `Icon` | Takes a name; plain or filled; two sizes | Everywhere |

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
| `MonthGrid` | 5 | Twelve months; optional second line, used for amounts from Phase 9 |
| `DayCalendar` | 5 | One day; optional dots |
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
- **Calendars: [React DayPicker](https://daypicker.dev/),** because Radix has none. It covers one day and a range of dates, and works right to left. It is added in Phase 5, with `DayCalendar`. `MonthGrid` is our own.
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
