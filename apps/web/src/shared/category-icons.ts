import type { CategoryKey } from "@squirrel/schemas";
import type { IconName } from "@squirrel/ui";

export const CATEGORY_ICONS: Record<CategoryKey, IconName> = {
  rent: "key",
  groceries: "shopping_cart",
  shopping: "shopping_bag",
  utilities: "bolt",
  health: "favorite",
  transport: "directions_bus",
  car: "directions_car",
  dining_out: "restaurant",
  insurance: "shield",
  pets: "pets",
  subscriptions: "subscriptions",
  gifts: "redeem",
  childcare: "child_care",
  other: "more_horiz",
};
