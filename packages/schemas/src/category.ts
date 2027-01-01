// Every new household starts with these, in this order. The app translates the keys.
export const STARTING_CATEGORY_KEYS = [
  "rent",
  "groceries",
  "shopping",
  "utilities",
  "health",
  "transport",
  "car",
  "dining_out",
  "insurance",
  "pets",
  "subscriptions",
  "gifts",
  "childcare",
  "other",
] as const;

export type CategoryKey = (typeof STARTING_CATEGORY_KEYS)[number];
