import type { Household } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import type { IconName } from "@squirrel/ui";
import { CATEGORY_ICONS } from "../../shared/category-icons";

export type Category = Household["categories"][number];

// The starting categories are translated. One with a name of its own shows that name. Without a
// category, for one that is not loaded yet, there is no name.
export function useCategoryLook() {
  const { t } = useTranslation();
  return (category: Category | undefined): { label: string; icon: IconName } => {
    const key = category?.defaultKey;
    return {
      label: category?.name ?? (key ? t(`category.${key}`) : ""),
      icon: key ? CATEGORY_ICONS[key] : "category",
    };
  };
}
