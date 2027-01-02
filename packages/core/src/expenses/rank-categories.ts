import type { CategoryKey } from "@squirrel/schemas";

type RankedCategory = { defaultKey: CategoryKey | null; recentUses: number };

// What a new home sees first, before it has habits of its own.
const FIRST_CHOICES: (CategoryKey | null)[] = ["groceries", "dining_out", "shopping", "car"];

function rankAtStart({ defaultKey }: RankedCategory) {
  const rank = FIRST_CHOICES.indexOf(defaultKey);
  return rank === -1 ? FIRST_CHOICES.length : rank;
}

// The most used first. All others stay in the order of the home.
export const rankCategories = <Category extends RankedCategory>(categories: readonly Category[]) =>
  categories.toSorted(
    (one, other) => other.recentUses - one.recentUses || rankAtStart(one) - rankAtStart(other),
  );
