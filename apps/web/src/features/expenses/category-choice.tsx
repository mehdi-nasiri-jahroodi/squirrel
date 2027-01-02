import { useTranslation } from "@squirrel/i18n";
import { Chip, OptionGrid, ResponsiveOverlay } from "@squirrel/ui";
import { useState } from "react";
import { type Category, useCategoryLook } from "./use-category-look";

const SHOWN_AT_ONCE = 4;

type CategoryChoiceProps = {
  // The most used first.
  categories: readonly Category[];
  // Empty until one is chosen.
  value: string;
  onChange: (categoryId: string) => void;
};

export function CategoryChoice({ categories, value, onChange }: CategoryChoiceProps) {
  const { t } = useTranslation();
  const describeCategory = useCategoryLook();
  const [isChoosing, setIsChoosing] = useState(false);
  // One that has no button of its own takes the place of the word "More".
  const fromMore = categories.slice(SHOWN_AT_ONCE).find(({ id }) => id === value);

  return (
    <div className="flex flex-wrap gap-2">
      {categories.slice(0, SHOWN_AT_ONCE).map((category) => {
        const { label, icon } = describeCategory(category);
        return (
          <Chip
            key={category.id}
            icon={icon}
            isChosen={category.id === value}
            onClick={() => onChange(category.id)}
          >
            {label}
          </Chip>
        );
      })}
      <Chip
        trailingIcon="arrow_drop_down"
        isWideOnPhone
        aria-haspopup="dialog"
        {...(fromMore && { isChosen: true })}
        onClick={() => setIsChoosing(true)}
      >
        {fromMore ? describeCategory(fromMore).label : t("expense_form.more.action")}
      </Chip>
      <ResponsiveOverlay
        phone="sheet"
        isOpen={isChoosing}
        onClose={() => setIsChoosing(false)}
        title={t("expense_form.all_categories.title")}
      >
        <OptionGrid
          label={t("expense_form.category.label")}
          value={value}
          onChange={onChange}
          onDone={() => setIsChoosing(false)}
          options={categories.map((category) => ({
            value: category.id,
            ...describeCategory(category),
          }))}
        />
      </ResponsiveOverlay>
    </div>
  );
}
