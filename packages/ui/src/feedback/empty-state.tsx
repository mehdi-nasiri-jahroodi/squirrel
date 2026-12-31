import type { ReactNode } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";

export type EmptyStateProps = {
  icon?: IconName;
  title: string;
  // What to do next.
  text?: string;
  action?: ReactNode;
};

export function EmptyState({ icon = "inbox", title, text, action }: EmptyStateProps) {
  return (
    <div className="grid justify-items-center gap-4 px-4 py-10 text-center">
      <span className="grid size-16 place-items-center rounded-xl bg-brand-tint text-on-brand-tint">
        <Icon name={icon} size={32} />
      </span>
      <div className="grid w-full max-w-sm gap-1 wrap-anywhere">
        <p className="text-lg font-bold">{title}</p>
        {text && <p className="text-text-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}
