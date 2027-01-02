import Add from "@material-symbols/svg-500/rounded/add.svg?react";
import ArrowBack from "@material-symbols/svg-500/rounded/arrow_back.svg?react";
import ArrowDropDown from "@material-symbols/svg-500/rounded/arrow_drop_down.svg?react";
import BarChart from "@material-symbols/svg-500/rounded/bar_chart.svg?react";
import Bolt from "@material-symbols/svg-500/rounded/bolt.svg?react";
import CalendarToday from "@material-symbols/svg-500/rounded/calendar_today.svg?react";
import Category from "@material-symbols/svg-500/rounded/category.svg?react";
import Check from "@material-symbols/svg-500/rounded/check.svg?react";
import ChevronLeft from "@material-symbols/svg-500/rounded/chevron_left.svg?react";
import ChevronRight from "@material-symbols/svg-500/rounded/chevron_right.svg?react";
import ChildCare from "@material-symbols/svg-500/rounded/child_care.svg?react";
import Close from "@material-symbols/svg-500/rounded/close.svg?react";
import ContentCopy from "@material-symbols/svg-500/rounded/content_copy.svg?react";
import Contrast from "@material-symbols/svg-500/rounded/contrast.svg?react";
import DarkMode from "@material-symbols/svg-500/rounded/dark_mode.svg?react";
import Delete from "@material-symbols/svg-500/rounded/delete.svg?react";
import DirectionsBus from "@material-symbols/svg-500/rounded/directions_bus.svg?react";
import DirectionsCar from "@material-symbols/svg-500/rounded/directions_car.svg?react";
import DonutSmallFilled from "@material-symbols/svg-500/rounded/donut_small-fill.svg?react";
import DonutSmall from "@material-symbols/svg-500/rounded/donut_small.svg?react";
import EditNote from "@material-symbols/svg-500/rounded/edit_note.svg?react";
import Error from "@material-symbols/svg-500/rounded/error.svg?react";
import EventRepeat from "@material-symbols/svg-500/rounded/event_repeat.svg?react";
import Favorite from "@material-symbols/svg-500/rounded/favorite.svg?react";
import Group from "@material-symbols/svg-500/rounded/group.svg?react";
import HomeFilled from "@material-symbols/svg-500/rounded/home-fill.svg?react";
import Home from "@material-symbols/svg-500/rounded/home.svg?react";
import Inbox from "@material-symbols/svg-500/rounded/inbox.svg?react";
import Key from "@material-symbols/svg-500/rounded/key.svg?react";
import LightMode from "@material-symbols/svg-500/rounded/light_mode.svg?react";
import Logout from "@material-symbols/svg-500/rounded/logout.svg?react";
import MoreHorizFilled from "@material-symbols/svg-500/rounded/more_horiz-fill.svg?react";
import MoreHoriz from "@material-symbols/svg-500/rounded/more_horiz.svg?react";
import NorthEast from "@material-symbols/svg-500/rounded/north_east.svg?react";
import Person from "@material-symbols/svg-500/rounded/person.svg?react";
import Pets from "@material-symbols/svg-500/rounded/pets.svg?react";
import ProgressActivity from "@material-symbols/svg-500/rounded/progress_activity.svg?react";
import ReceiptLongFilled from "@material-symbols/svg-500/rounded/receipt_long-fill.svg?react";
import ReceiptLong from "@material-symbols/svg-500/rounded/receipt_long.svg?react";
import Redeem from "@material-symbols/svg-500/rounded/redeem.svg?react";
import Refresh from "@material-symbols/svg-500/rounded/refresh.svg?react";
import Restaurant from "@material-symbols/svg-500/rounded/restaurant.svg?react";
import Savings from "@material-symbols/svg-500/rounded/savings.svg?react";
import Search from "@material-symbols/svg-500/rounded/search.svg?react";
import Settings from "@material-symbols/svg-500/rounded/settings.svg?react";
import Shield from "@material-symbols/svg-500/rounded/shield.svg?react";
import ShoppingBag from "@material-symbols/svg-500/rounded/shopping_bag.svg?react";
import ShoppingCart from "@material-symbols/svg-500/rounded/shopping_cart.svg?react";
import SouthWest from "@material-symbols/svg-500/rounded/south_west.svg?react";
import Speed from "@material-symbols/svg-500/rounded/speed.svg?react";
import Subscriptions from "@material-symbols/svg-500/rounded/subscriptions.svg?react";
import Tune from "@material-symbols/svg-500/rounded/tune.svg?react";
import Undo from "@material-symbols/svg-500/rounded/undo.svg?react";
import Visibility from "@material-symbols/svg-500/rounded/visibility.svg?react";
import VisibilityOff from "@material-symbols/svg-500/rounded/visibility_off.svg?react";

// Every icon in use. Only these reach the app. A new icon is one import and one line here, and a
// line in MIRRORED_ICONS if it points along the text.
export const ICONS = {
  add: Add,
  arrow_back: ArrowBack,
  arrow_drop_down: ArrowDropDown,
  bar_chart: BarChart,
  bolt: Bolt,
  calendar_today: CalendarToday,
  category: Category,
  check: Check,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  child_care: ChildCare,
  close: Close,
  content_copy: ContentCopy,
  contrast: Contrast,
  dark_mode: DarkMode,
  delete: Delete,
  directions_bus: DirectionsBus,
  directions_car: DirectionsCar,
  donut_small: DonutSmall,
  edit_note: EditNote,
  error: Error,
  event_repeat: EventRepeat,
  favorite: Favorite,
  group: Group,
  home: Home,
  inbox: Inbox,
  key: Key,
  light_mode: LightMode,
  logout: Logout,
  more_horiz: MoreHoriz,
  north_east: NorthEast,
  person: Person,
  pets: Pets,
  progress_activity: ProgressActivity,
  receipt_long: ReceiptLong,
  redeem: Redeem,
  refresh: Refresh,
  restaurant: Restaurant,
  savings: Savings,
  search: Search,
  settings: Settings,
  shield: Shield,
  shopping_bag: ShoppingBag,
  shopping_cart: ShoppingCart,
  south_west: SouthWest,
  speed: Speed,
  subscriptions: Subscriptions,
  tune: Tune,
  undo: Undo,
  visibility: Visibility,
  visibility_off: VisibilityOff,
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
export const MIRRORED_ICONS: ReadonlySet<IconName> = new Set([
  "arrow_back",
  "chevron_left",
  "chevron_right",
]);

export const ICON_NAMES = Object.keys(ICONS) as IconName[]; // Safe: the keys of ICONS itself.
