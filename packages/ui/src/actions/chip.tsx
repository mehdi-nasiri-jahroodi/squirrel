import type { ComponentProps } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";

export type ChipProps = Omit<ComponentProps<"button">, "className"> & {
  icon?: IconName;
  // An arrow for a chip that opens a menu, or a cross for one that can be removed.
  trailingIcon?: IconName;
  // Leave it out for a chip that only does something, such as "More".
  isChosen?: boolean;
};

export function Chip({ icon, trailingIcon, isChosen, children, ...rest }: ChipProps) {
  const look = isChosen
    ? "rounded-pill bg-brand text-on-brand"
    : "rounded-md bg-surface text-text disabled:text-text-muted";
  const shownIcon = isChosen ? "check" : icon;

  return (
    <button
      type="button"
      {...rest}
      aria-pressed={isChosen}
      className={`pressable focus-ring inline-flex min-h-12 items-center gap-2 px-4 text-sm font-bold ${look}`}
    >
      {shownIcon && <Icon name={shownIcon} size={20} />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} size={20} />}
    </button>
  );
}
