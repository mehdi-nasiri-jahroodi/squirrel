import type { ComponentProps } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";
import { Spinner } from "../icons/spinner";

const VARIANT_CLASSES = {
  plain: "text-text",
  neutral: "bg-surface text-text",
  tonal: "bg-brand-tint text-on-brand-tint",
  filled: "bg-brand text-on-brand",
};

export type IconButtonProps = Omit<
  ComponentProps<"button">,
  "className" | "children" | "aria-label"
> & {
  icon: IconName;
  // What the button does, for screen readers. There are no words to see.
  label: string;
  variant?: keyof typeof VARIANT_CLASSES;
  isLoading?: boolean;
};

export function IconButton({
  icon,
  label,
  variant = "plain",
  isLoading = false,
  disabled = false,
  ...rest
}: IconButtonProps) {
  const look = disabled ? "bg-surface text-text-muted" : VARIANT_CLASSES[variant];

  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      aria-label={label}
      aria-busy={isLoading || undefined}
      className={`pressable focus-ring grid size-12 shrink-0 place-items-center rounded-full ${look}`}
    >
      {isLoading ? <Spinner /> : <Icon name={icon} />}
    </button>
  );
}
