import type { Household } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { BottomSheet, Button, Chip, ListGroup, Menu, SearchField, Select } from "@squirrel/ui";
import { type ReactNode, type RefObject, useState } from "react";
import { useExpenseFilters } from "./expense-filters-provider";
import { focusPage } from "./focus-page";
import { type FilterField, useFilterFields } from "./use-filter-fields";

// In a wide window: one menu for each filter.
function FilterMenus({ fields }: { fields: FilterField[] }) {
  const { t } = useTranslation();
  const { isFiltering, clearFilters } = useExpenseFilters();

  return (
    <div className="hidden flex-wrap items-center gap-2 md:flex">
      {fields.map(({ name, label, options, value, chosen, choose }) => (
        <Menu
          key={name}
          trigger={
            <Chip trailingIcon="arrow_drop_down" isChosen={chosen !== undefined}>
              {chosen === undefined
                ? label
                : t("expenses.chosen_filter.label", { filter: label, value: chosen })}
            </Chip>
          }
          options={options.map((option) => ({
            label: option.label,
            ...(option.icon && { icon: option.icon }),
            isChosen: option.value === value,
            onSelect: () => choose(option.value),
          }))}
        />
      ))}
      {isFiltering && (
        <Button
          variant="text"
          onClick={(event) => {
            focusPage(event.currentTarget);
            clearFilters();
          }}
        >
          {t("expenses.clear_filters.action")}
        </Button>
      )}
    </div>
  );
}

type FilterPanelProps = {
  fields: FilterField[];
  // How many expenses fit. Undefined while they load.
  foundCount: number | undefined;
};

// On a phone: one button for the panel, and beside it what is chosen there. A tap removes it.
function FilterPanel({ fields, foundCount }: FilterPanelProps) {
  const { t } = useTranslation();
  const { isFiltering, clearFilters } = useExpenseFilters();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div className="flex flex-wrap gap-2 md:hidden">
      <Chip
        icon="tune"
        trailingIcon="arrow_drop_down"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        {t("expenses.filter.action")}
      </Chip>
      {fields.map(
        ({ name, label, chosen, remove }) =>
          chosen !== undefined && (
            <Chip
              key={name}
              isChosen
              trailingIcon="close"
              aria-label={t("expenses.remove_filter.action", { filter: label, value: chosen })}
              onClick={(event) => {
                focusPage(event.currentTarget);
                remove();
              }}
            >
              {t("expenses.chosen_filter.label", { filter: label, value: chosen })}
            </Chip>
          ),
      )}
      <BottomSheet
        isOpen={isOpen}
        onClose={close}
        title={t("expenses.filter.title")}
        actions={
          <>
            {isFiltering && (
              <Button size="large" variant="tonal" onClick={clearFilters}>
                {t("expenses.clear_filters.action")}
              </Button>
            )}
            <Button size="large" onClick={close}>
              {foundCount === undefined
                ? t("expenses.show_expenses.action")
                : t("expenses.show_found.action", { count: foundCount })}
            </Button>
          </>
        }
      >
        <ListGroup kind="fields">
          {fields.map(({ name, label, options, value, choose }) => (
            <Select key={name} label={label} options={options} value={value} onChange={choose} />
          ))}
        </ListGroup>
      </BottomSheet>
    </div>
  );
}

type ExpenseFiltersProps = {
  home: Household;
  foundCount: number | undefined;
  // For the button in the header that opens the search on a phone.
  searchRef: RefObject<HTMLInputElement | null>;
  // Before the filters, such as the way back from one day to the month.
  children: ReactNode;
};

export function ExpenseFilters({ home, foundCount, searchRef, children }: ExpenseFiltersProps) {
  const { t } = useTranslation();
  const { filters, setSearch, isSearchOpen } = useExpenseFilters();
  const fields = useFilterFields(home);

  return (
    <div
      role="group"
      aria-label={t("expenses.filters.label")}
      className="flex flex-wrap items-center gap-2"
    >
      {children}
      <FilterMenus fields={fields} />
      <FilterPanel fields={fields} foundCount={foundCount} />
      <div className={`w-full md:ms-auto md:block md:w-72 ${isSearchOpen ? "" : "hidden"}`}>
        <SearchField
          inputRef={searchRef}
          label={t("expenses.search.label")}
          value={filters.search}
          onChange={setSearch}
        />
      </div>
    </div>
  );
}
