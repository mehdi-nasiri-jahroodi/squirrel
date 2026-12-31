import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";

const VARIANT_CLASSES = {
  tint: "bg-brand-tint text-on-brand-tint",
  neutral: "bg-surface-high text-text",
};

export type IconBadgeProps = { icon: IconName; variant?: keyof typeof VARIANT_CLASSES };

export function IconBadge({ icon, variant = "tint" }: IconBadgeProps) {
  return (
    <span
      className={`grid size-10 shrink-0 place-items-center rounded-md ${VARIANT_CLASSES[variant]}`}
    >
      <Icon name={icon} />
    </span>
  );
}
