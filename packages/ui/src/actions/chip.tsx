import type { ComponentProps } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";

export type ChipProps = Omit<ComponentProps<"button">, "className"> & {
  icon?: IconName;
  // An arrow for a chip that opens a menu, or a cross for one that can be removed.
  trailingIcon?: IconName;
  // Leave it out for a chip that only does something, such as "More".
  isChosen?: boolean;
  // Its own row on a phone. In a wide window it is as wide as its words.
  isWideOnPhone?: boolean;
};

export function Chip({
  icon,
  trailingIcon,
  isChosen,
  isWideOnPhone = false,
  children,
  ...rest
}: ChipProps) {
  // Lighter than a filled Button, so only the main action of a screen looks like one.
  const look = isChosen
    ? "rounded-pill bg-brand-tint text-on-brand-tint ring-2 ring-inset ring-brand-text"
    : "rounded-md bg-surface text-text disabled:text-text-muted";
  const shownIcon = isChosen ? "check" : icon;

  return (
    <button
      type="button"
      {...rest}
      aria-pressed={isChosen}
      className={`pressable focus-ring inline-flex min-h-12 max-w-full items-center gap-2 px-4 text-sm font-bold ${look} ${isWideOnPhone ? "w-full justify-center md:w-auto" : ""}`}
    >
      {shownIcon && <Icon name={shownIcon} size={20} />}
      {/* A long name breaks into lines instead of leaving the screen. */}
      <span className="min-w-0 text-start wrap-anywhere">{children}</span>
      {trailingIcon && <Icon name={trailingIcon} size={20} />}
    </button>
  );
}
