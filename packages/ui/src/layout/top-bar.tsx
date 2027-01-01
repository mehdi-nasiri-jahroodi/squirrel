import { useTranslation } from "@squirrel/i18n";
import type { ReactNode } from "react";
import type { NavItem, NavLink } from "./nav-link";

export type TopBarProps = {
  // The name of the household.
  title: string;
  items: readonly NavItem[];
  Link: NavLink;
  // The main action and the profile, at the end.
  actions: ReactNode;
};

// One row in a wide window. In a narrower one, the links move into a row of their own.
export function TopBar({ title, items, Link, actions }: TopBarProps) {
  const { t } = useTranslation();

  return (
    <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-8 py-4 lg:flex-nowrap">
      <span className="min-w-0 flex-1 truncate text-lg font-bold lg:flex-initial">{title}</span>
      <nav
        aria-label={t("ui.navigation.label")}
        className="order-last w-full lg:order-none lg:w-auto lg:shrink-0"
      >
        <ul className="flex flex-wrap gap-1">
          {items.map(({ label, href, isOpen }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isOpen ? "page" : undefined}
                className={`pressable focus-ring flex min-h-11 items-center rounded-full px-4 ${isOpen ? "bg-brand-tint font-bold text-on-brand-tint" : "text-text-muted"}`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="ms-auto flex shrink-0 items-center gap-3">{actions}</div>
    </header>
  );
}
