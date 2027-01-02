import { useTranslation } from "@squirrel/i18n";
import { IconButton } from "../actions/icon-button";
import { Icon } from "../icons/icon";
import type { FilledIconName } from "../icons/icon-list";
import type { NavItem, NavLink } from "./nav-link";

type BottomBarItem = { icon: FilledIconName } & (
  | NavItem
  // Opens a panel instead of a page. isOpen: the open page is one of those in the panel.
  | { label: string; isOpen: boolean; onClick: () => void }
);

export type BottomBarProps = {
  // Four fit on a small phone. Only the open one shows its label.
  items: readonly BottomBarItem[];
  Link: NavLink;
} & ({ addLabel: string; onAdd: () => void } | { addLabel?: never; onAdd?: never });

function BottomBarEntry({ item, Link }: { item: BottomBarItem; Link: NavLink }) {
  const { icon, label, isOpen } = item;
  const shared = {
    "aria-current": isOpen ? ("page" as const) : undefined,
    className: `pressable focus-ring flex h-12 min-w-11 max-w-full items-center justify-center gap-2 rounded-full ${isOpen ? "bg-brand-tint px-3 font-bold text-on-brand-tint" : "text-text-muted"}`,
    children: (
      <>
        <Icon name={icon} isFilled={isOpen} />
        <span className={isOpen ? "truncate" : "sr-only"}>{label}</span>
      </>
    ),
  };

  if ("href" in item) return <Link href={item.href} {...shared} />;
  return <button type="button" aria-haspopup="dialog" onClick={item.onClick} {...shared} />;
}

export function BottomBar({ items, Link, addLabel, onAdd }: BottomBarProps) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex w-full max-w-md items-center gap-2 rounded-full bg-surface-high p-1.5 shadow-xl">
      <nav aria-label={t("ui.navigation.label")} className="min-w-0 flex-1">
        <ul className="flex items-center justify-between">
          {items.map((item) => (
            <li key={item.label} className={item.isOpen ? "min-w-0" : ""}>
              <BottomBarEntry item={item} Link={Link} />
            </li>
          ))}
        </ul>
      </nav>
      {onAdd && <IconButton icon="add" label={addLabel} variant="filled" onClick={onAdd} />}
    </div>
  );
}
