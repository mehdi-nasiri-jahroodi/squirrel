import type { ComponentType } from "react";
import { Buttons, Chips, IconButtons, SegmentedControls } from "./actions/actions";
import { DateFields, DayCalendars, ExpenseCalendar, MonthGrids } from "./calendars/calendars";
import { ExpenseTable } from "./data/expense-table";
import { Avatars, Badges, IconBadges, Lists, SectionHeaders } from "./data/lists";
import { Amounts, Cards, Stats, SummaryLists } from "./data/numbers";
import { ReportTable } from "./data/report-table";
import { Banners, EmptyStates, ErrorStates, Skeletons, Toasts } from "./feedback/messages";
import { ProgressBars, WavyBars } from "./feedback/progress";
import { AmountsByLanguage } from "./foundation/amounts-by-language";
import { Colors } from "./foundation/colors";
import { Icons } from "./foundation/icons";
import { Shapes } from "./foundation/shapes";
import { Type } from "./foundation/type";
import { FieldGroups, OptionGrids, RadioGroups, Switches } from "./inputs/choices";
import {
  AmountInputs,
  CopyFields,
  FieldRows,
  PickerFields,
  SearchFields,
  Selects,
  TextFields,
} from "./inputs/fields";
import { AppFrames, Forms, PageHeaders, SplitLayouts } from "./layout/layouts";
import { Menus, Popovers } from "./overlays/floating";
import { BottomSheets, ConfirmDialogs, Dialogs, FullScreenPanels } from "./overlays/panels";
import { ResponsiveOverlays } from "./overlays/responsive-overlays";

export type Part = { name: string; note?: string; Example: ComponentType };
export type Group = { id: string; title: string; note: string; parts: Part[] };

// The menu and the page both come from this list. A new component is one new line.
export const GROUPS: Group[] = [
  {
    id: "foundation",
    title: "Foundation",
    note: "What every component is made of.",
    parts: [
      { name: "Colors", note: "Red text is used only on page and surface.", Example: Colors },
      {
        name: "Type",
        note: "Roboto Flex. Titles and large numbers are a little wider.",
        Example: Type,
      },
      { name: "Corners, spacing and heights", Example: Shapes },
      {
        name: "Icons",
        note: "Back and next turn around from right to left. The others do not.",
        Example: Icons,
      },
      {
        name: "Amounts by language",
        note: "Digits of equal width, in three languages.",
        Example: AmountsByLanguage,
      },
    ],
  },
  {
    id: "actions",
    title: "Actions",
    note: "Use the mouse and the Tab key to see hover, pressed and focus.",
    parts: [
      { name: "Button", note: "“Saving” ignores clicks.", Example: Buttons },
      { name: "IconButton", Example: IconButtons },
      { name: "Chip", Example: Chips },
      { name: "SegmentedControl", Example: SegmentedControls },
    ],
  },
  {
    id: "inputs",
    title: "Inputs",
    note: "The arrow keys move inside a group of choices.",
    parts: [
      { name: "TextField", note: "Empty the home name for an error.", Example: TextFields },
      { name: "AmountInput", note: "Type a minus for an error.", Example: AmountInputs },
      { name: "SearchField", Example: SearchFields },
      { name: "Select", note: "A menu in a wide window, a sheet on a phone.", Example: Selects },
      { name: "CopyField", note: "Copies the whole link.", Example: CopyFields },
      { name: "PickerField", note: "Opens what comes from outside.", Example: PickerFields },
      {
        name: "FieldRow",
        note: "Beside each other in a wide window, rows on a phone.",
        Example: FieldRows,
      },
      {
        name: "DateField",
        note: "Today is 16 January 2027 here. A calendar beside it in a wide window, a sheet on a phone.",
        Example: DateFields,
      },
      { name: "OptionGrid", Example: OptionGrids },
      { name: "RadioGroup", Example: RadioGroups },
      { name: "FieldGroup", note: "Gives a row of chips an error text.", Example: FieldGroups },
      { name: "Switch", note: "Tap anywhere on the row.", Example: Switches },
    ],
  },
  {
    id: "calendars",
    title: "Calendars",
    note: "Today is 16 January 2027 here. The arrow keys move between days.",
    parts: [
      {
        name: "Month or day",
        note: "Both together, as Expenses will open them.",
        Example: ExpenseCalendar,
      },
      { name: "MonthGrid", Example: MonthGrids },
      {
        name: "DayCalendar",
        note: "With arrows for the month, and with the days of a budget month that starts on day 25.",
        Example: DayCalendars,
      },
    ],
  },
  {
    id: "overlays",
    title: "Surfaces and overlays",
    note: "Overlays close with their button, a tap outside or Escape.",
    parts: [
      { name: "Card", Example: Cards },
      {
        name: "ResponsiveOverlay",
        note: "A dialog in a wide window, full screen on a phone. A form in one is under “Frame and forms”.",
        Example: ResponsiveOverlays,
      },
      { name: "Dialog", Example: Dialogs },
      { name: "BottomSheet", Example: BottomSheets },
      { name: "FullScreenPanel", Example: FullScreenPanels },
      { name: "ConfirmDialog", note: "A tap outside does not close it.", Example: ConfirmDialogs },
      { name: "Popover", Example: Popovers },
      { name: "Menu", Example: Menus },
    ],
  },
  {
    id: "data",
    title: "Lists and data",
    note: "For showing expenses, people and amounts.",
    parts: [
      {
        name: "ListGroup and ListRow",
        note: "For showing things, not for choosing one. For choosing, use RadioGroup or Select.",
        Example: Lists,
      },
      { name: "SectionHeader", Example: SectionHeaders },
      {
        name: "Table",
        note: "Click Date or Amount to sort. The colored row is for adding an expense.",
        Example: ExpenseTable,
      },
      {
        name: "Table, wide",
        note: "Scrolls sideways; the first column stays in view.",
        Example: ReportTable,
      },
      { name: "Amount", note: "A long amount gets smaller.", Example: Amounts },
      { name: "Stat", Example: Stats },
      {
        name: "SummaryList",
        note: "The background comes from the Card around it.",
        Example: SummaryLists,
      },
      { name: "Avatar", Example: Avatars },
      { name: "IconBadge", Example: IconBadges },
      { name: "Badge", Example: Badges },
    ],
  },
  {
    id: "feedback",
    title: "Progress and feedback",
    note: "How far something is, and what just happened.",
    parts: [
      {
        name: "ProgressBar",
        note: "The small line marks today. A bar past it is ahead of the calendar.",
        Example: ProgressBars,
      },
      {
        name: "WavyBar",
        note: "Only for the spending of the month. The spent part is wavy.",
        Example: WavyBars,
      },
      { name: "Toast", note: "Disappears after 8 seconds.", Example: Toasts },
      { name: "Banner", Example: Banners },
      { name: "EmptyState", Example: EmptyStates },
      {
        name: "ErrorState",
        note: "Try again loads for 2 seconds and fails again.",
        Example: ErrorStates,
      },
      { name: "Skeleton", note: "Shown while something loads.", Example: Skeletons },
    ],
  },
  {
    id: "layout",
    title: "Frame and forms",
    note: "What stands around every page, and how a form is built.",
    parts: [
      {
        name: "AppFrame, TopBar and BottomBar",
        note: "The links and “Add expense” work.",
        Example: AppFrames,
      },
      {
        name: "SplitLayout",
        note: "The month page above uses it too, inside the frame.",
        Example: SplitLayouts,
      },
      {
        name: "Form",
        note: "Save it empty for errors, as a refund without a note, or with the note “offline” for a failed save.",
        Example: Forms,
      },
      // Last, because its page titles would mix up the order of the headings after it.
      { name: "PageHeader", Example: PageHeaders },
    ],
  },
];

// The address of a part, such as #inputs/select. It is also the ID of the part on the page.
export function buildPartId(group: Group, part: Part) {
  return `${group.id}/${part.name.toLowerCase().replaceAll(/[^a-z]+/g, "-")}`;
}
