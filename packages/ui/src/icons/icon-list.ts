import Add from "@material-symbols/svg-500/rounded/add.svg?react";
import ArrowBack from "@material-symbols/svg-500/rounded/arrow_back.svg?react";
import Check from "@material-symbols/svg-500/rounded/check.svg?react";
import ChevronRight from "@material-symbols/svg-500/rounded/chevron_right.svg?react";
import Close from "@material-symbols/svg-500/rounded/close.svg?react";
import DonutSmallFilled from "@material-symbols/svg-500/rounded/donut_small-fill.svg?react";
import DonutSmall from "@material-symbols/svg-500/rounded/donut_small.svg?react";
import HomeFilled from "@material-symbols/svg-500/rounded/home-fill.svg?react";
import Home from "@material-symbols/svg-500/rounded/home.svg?react";
import MoreHorizFilled from "@material-symbols/svg-500/rounded/more_horiz-fill.svg?react";
import MoreHoriz from "@material-symbols/svg-500/rounded/more_horiz.svg?react";
import ReceiptLongFilled from "@material-symbols/svg-500/rounded/receipt_long-fill.svg?react";
import ReceiptLong from "@material-symbols/svg-500/rounded/receipt_long.svg?react";
import Search from "@material-symbols/svg-500/rounded/search.svg?react";

// Every icon in use. Only these reach the app. A new icon is one import and one line here, and a
// line in MIRRORED_ICONS if it points along the text.
export const ICONS = {
  add: Add,
  arrow_back: ArrowBack,
  check: Check,
  chevron_right: ChevronRight,
  close: Close,
  donut_small: DonutSmall,
  home: Home,
  more_horiz: MoreHoriz,
  receipt_long: ReceiptLong,
  search: Search,
};

export type IconName = keyof typeof ICONS;

// The navigation shows the open page with these.
export const FILLED_ICONS = {
  donut_small: DonutSmallFilled,
  home: HomeFilled,
  more_horiz: MoreHorizFilled,
  receipt_long: ReceiptLongFilled,
};

export type FilledIconName = keyof typeof FILLED_ICONS;

// Icons that point along the text turn around in a right-to-left language.
export const MIRRORED_ICONS: ReadonlySet<IconName> = new Set(["arrow_back", "chevron_right"]);

export const ICON_NAMES = Object.keys(ICONS) as IconName[]; // Safe: the keys of ICONS itself.
