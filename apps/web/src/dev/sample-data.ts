// Invented data that several sections show.
export const CATEGORIES = [
  { value: "groceries", label: "Groceries", icon: "shopping_cart" },
  { value: "dining", label: "Dining out", icon: "restaurant" },
  { value: "shopping", label: "Shopping", icon: "shopping_bag" },
  { value: "car", label: "Car", icon: "directions_car" },
  { value: "other", label: "Other", icon: "more_horiz" },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];

export const MEMBERS = [
  { value: "alex", label: "Alex" },
  { value: "sam", label: "Sam" },
  { value: "mia", label: "Mia" },
] as const;

export type Member = (typeof MEMBERS)[number]["value"];

export function euros(amountMinor: number) {
  return { amountMinor, currency: "EUR" } as const;
}
