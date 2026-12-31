import type { ComponentProps } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";

const VARIANT_CLASSES = {
  filled: "bg-brand text-on-brand",
  tonal: "bg-brand-tint text-on-brand-tint",
  outlined: "border border-text-muted text-brand-text",
  text: "text-brand-text",
  // Only for the last yes before something is deleted or ended.
  destructive: "bg-status-over text-page",
  // For the colored panels, where the other variants cannot be seen.
  on_brand: "bg-on-brand text-brand [--focus-color:var(--color-on-brand)]",
};

const SIZE_CLASSES = {
  medium: "min-h-12 rounded-full px-5",
  // The main action at the end of a form.
  large: "min-h-14 rounded-lg px-6 text-lg",
};

const DISABLED_CLASSES = "border border-transparent bg-surface text-text-muted";

export type ButtonProps = Omit<ComponentProps<"button">, "className"> & {
  variant?: keyof typeof VARIANT_CLASSES;
  size?: keyof typeof SIZE_CLASSES;
  icon?: IconName;
  isFullWidth?: boolean;
  isLoading?: boolean;
};

function ButtonIcon({ icon, isLoading }: { icon: IconName | undefined; isLoading: boolean }) {
  if (isLoading) {
    return (
      <span className="animate-spin motion-reduce:animate-none">
        <Icon name="progress_activity" size={20} />
      </span>
    );
  }
  return icon ? <Icon name={icon} size={20} /> : null;
}

export function Button({
  variant = "filled",
  size = "medium",
  icon,
  isFullWidth = false,
  isLoading = false,
  disabled = false,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const look = disabled ? DISABLED_CLASSES : VARIANT_CLASSES[variant];

  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      // Not disabled while loading: that would take the focus away from someone using the keyboard.
      aria-disabled={isLoading || undefined}
      aria-busy={isLoading || undefined}
      onClick={(event) => {
        // Also stops a form from being sent twice.
        if (isLoading) event.preventDefault();
        else onClick?.(event);
      }}
      className={`pressable focus-ring inline-flex items-center justify-center gap-2 font-bold ${look} ${SIZE_CLASSES[size]} ${isFullWidth ? "w-full" : ""}`}
    >
      <ButtonIcon icon={icon} isLoading={isLoading} />
      {children}
    </button>
  );
}
