import { expect, test } from "bun:test";
import { type CategoryKey, STARTING_CATEGORY_KEYS } from "@squirrel/schemas";
import { rankCategories } from "./rank-categories";

const buildHome = (uses: Partial<Record<CategoryKey, number>> = {}) =>
  STARTING_CATEGORY_KEYS.map((defaultKey) => ({ defaultKey, recentUses: uses[defaultKey] ?? 0 }));
const readKeys = (categories: { defaultKey: CategoryKey | null }[]) =>
  categories.map(({ defaultKey }) => defaultKey);

test("a new home starts with four everyday categories, then its own order", () => {
  expect(readKeys(rankCategories(buildHome()))).toEqual([
    "groceries",
    "dining_out",
    "shopping",
    "car",
    "rent",
    "utilities",
    "health",
    "transport",
    "insurance",
    "pets",
    "subscriptions",
    "gifts",
    "childcare",
    "other",
  ]);
});

test("the most used come first, and equal ones keep the order of a new home", () => {
  const ranked = rankCategories(buildHome({ pets: 9, health: 2, car: 2, rent: 1 }));

  expect(readKeys(ranked).slice(0, 6)).toEqual([
    "pets",
    "car",
    "health",
    "rent",
    "groceries",
    "dining_out",
  ]);
});

test("a category the home made itself counts like any other", () => {
  const own = { defaultKey: null, recentUses: 1 };

  expect(rankCategories([...buildHome(), own])[0]).toEqual(own);
  expect(rankCategories([{ ...own, recentUses: 0 }, ...buildHome()])[4]?.defaultKey).toBeNull();
});

test("the list of the home itself stays as it is", () => {
  const home = buildHome({ other: 3 });
  rankCategories(home);
  expect(readKeys(home)).toEqual([...STARTING_CATEGORY_KEYS]);
});
