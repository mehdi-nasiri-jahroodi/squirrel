import type { Household } from "@squirrel/api-client";
import { rankCategories } from "@squirrel/core";
import { useTranslation } from "@squirrel/i18n";
import type { Choice } from "@squirrel/ui";
import { EVERYONE } from "./expense-form-schema";
import { useExpenseFilters } from "./expense-filters-provider";
import { useCategoryLook } from "./use-category-look";

const ALL = "all";

// Category, paid by and for whom, each with one value. Menus show them on the web, a panel on a
// phone.
export function useFilterFields(home: Household) {
  const { t } = useTranslation();
  const describeCategory = useCategoryLook();
  const { filters, setFilters } = useExpenseFilters();
  const listPeople = (people: Household["members"]) =>
    people.map(({ id, displayName }) => ({ value: id, label: displayName }));

  function buildField(
    name: "categoryId" | "paidBy" | "forWhom",
    label: string,
    // The first choice, which lets everything through.
    allLabel: string,
    choices: Choice<string>[],
  ) {
    const filter = filters[name];
    const value = filter === undefined ? ALL : (filter ?? EVERYONE);
    const options = [{ value: ALL, label: allLabel }, ...choices];
    return {
      name,
      label,
      options,
      value,
      // Undefined while it lets everything through.
      chosen: value === ALL ? undefined : options.find((option) => option.value === value)?.label,
      choose: (next: string) => {
        const chosen = next === EVERYONE ? null : next;
        setFilters({ ...filters, [name]: next === ALL ? undefined : chosen });
      },
      remove: () => setFilters({ ...filters, [name]: undefined }),
    };
  }

  return [
    buildField(
      "categoryId",
      t("expense_form.category.label"),
      t("expenses.any_category.label"),
      rankCategories(home.categories).map((category) => ({
        value: category.id,
        ...describeCategory(category),
      })),
    ),
    buildField(
      "paidBy",
      t("expense_form.paid_by.label"),
      t("expenses.anyone_paid.label"),
      // Only adults pay.
      listPeople(home.members.filter(({ type }) => type === "adult")),
    ),
    buildField("forWhom", t("expense_form.for_whom.label"), t("expenses.any_for_whom.label"), [
      { value: EVERYONE, label: t("expense_form.everyone.label") },
      ...listPeople(home.members),
    ]),
  ];
}

export type FilterField = ReturnType<typeof useFilterFields>[number];
