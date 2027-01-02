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
  // One chosen from "More" gets a button of its own beside them.
  const shown = categories.filter(({ id }, index) => index < SHOWN_AT_ONCE || id === value);

  return (
    <div className="flex flex-wrap gap-2">
      {shown.map((category) => {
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
        onClick={() => setIsChoosing(true)}
      >
        {t("expense_form.more.action")}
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
