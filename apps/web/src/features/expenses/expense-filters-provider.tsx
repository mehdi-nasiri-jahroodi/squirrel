import type { Household } from "@squirrel/api-client";
import { type ExpenseFilters, filterExpenses } from "@squirrel/core";
import type { Expense } from "@squirrel/schemas";
import { createContext, type ReactNode, use, useLayoutEffect, useRef, useState } from "react";
import { useCategoryLook } from "./use-category-look";

const NO_FILTERS: ExpenseFilters = { search: "" };

type Store = {
  filters: ExpenseFilters;
  setFilters: (filters: ExpenseFilters) => void;
  // As they are at the moment of asking, for a message that comes long after its form is gone.
  readFilters: () => ExpenseFilters;
  // On a phone, the search stays open until the person closes it, also when its text is empty.
  isSearchOpen: boolean;
  setIsSearchOpen: (isOpen: boolean) => void;
};

const FiltersContext = createContext<Store | null>(null);

// Around the page and the form of a home: the form says when the filters hide what it has saved.
// They are not in the address, because a search can be private.
export function ExpenseFiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const latest = useRef(filters);
  useLayoutEffect(() => {
    latest.current = filters;
    // In another home, a late message must not go by the filters of this one.
    return () => {
      latest.current = NO_FILTERS;
    };
  }, [filters]);

  return (
    <FiltersContext
      value={{
        filters,
        setFilters,
        readFilters: () => latest.current,
        isSearchOpen,
        setIsSearchOpen,
      }}
    >
      {children}
    </FiltersContext>
  );
}

export function useExpenseFilters() {
  const store = use(FiltersContext);
  if (!store) throw new Error("useExpenseFilters needs an ExpenseFiltersProvider around it");
  const { filters, setFilters } = store;
  const { search, ...chosen } = filters;

  return {
    ...store,
    isSearching: search.trim() !== "",
    isFiltering: Object.values(chosen).some((value) => value !== undefined),
    setSearch: (next: string) => {
      setFilters({ ...filters, search: next });
      if (next !== "") store.setIsSearchOpen(true);
    },
    clearFilters: () => setFilters({ search }),
    clearAll: () => setFilters(NO_FILTERS),
  };
}

// Leaves only the expenses that fit the filters and the search.
export function useFilterExpenses(home: Household) {
  const describeCategory = useCategoryLook();
  const nameCategory = (categoryId: string) =>
    describeCategory(home.categories.find(({ id }) => id === categoryId)).label;
  return (expenses: Expense[], filters: ExpenseFilters) =>
    filterExpenses(expenses, filters, nameCategory);
}
