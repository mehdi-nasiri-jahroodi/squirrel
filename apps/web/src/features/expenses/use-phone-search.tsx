import { useTranslation } from "@squirrel/i18n";
import { IconButton } from "@squirrel/ui";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { useExpenseFilters } from "./expense-filters-provider";

// On a phone, the search stays behind a button until it is needed.
export function usePhoneSearch() {
  const { t } = useTranslation();
  const { setSearch, isSearchOpen, setIsSearchOpen } = useExpenseFilters();
  const searchRef = useRef<HTMLInputElement>(null);

  function toggle() {
    if (isSearchOpen) setSearch("");
    // At once: a phone opens its keyboard only for a focus that belongs to the tap.
    flushSync(() => setIsSearchOpen(!isSearchOpen));
    if (!isSearchOpen) searchRef.current?.focus();
  }

  const button = (
    <div className="md:hidden">
      <IconButton
        variant="neutral"
        icon={isSearchOpen ? "close" : "search"}
        label={isSearchOpen ? t("expenses.close_search.action") : t("expenses.search.action")}
        onClick={toggle}
      />
    </div>
  );
  return { searchRef, button };
}
