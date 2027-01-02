import type { ReactNode } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";
import { Spinner } from "../icons/spinner";

type ListRowBasics = {
  title: string;
  help?: string;
  icon?: IconName;
  // Instead of an icon: an Avatar or an IconBadge.
  leading?: ReactNode;
  value?: ReactNode;
  // For a setting, where the title matters more than the value.
  isValueMuted?: boolean | undefined;
  // Under the value, such as "Waiting".
  badge?: ReactNode;
};

export type ListRowProps = ListRowBasics &
  (
    | {
        onClick?: never;
        hasArrow?: never;
        isCommand?: never;
        isChosen?: never;
        isLoading?: never;
        action?: ReactNode;
      }
    // The whole row is one button, so it cannot hold a second one. The types cannot check this
    // for leading, value and badge.
    | {
        onClick: () => void;
        hasArrow?: boolean;
        // Does something instead of opening its content, such as "Add a person".
        isCommand?: boolean;
        // The one of several that is open now, such as a home. It gets a check.
        isChosen?: boolean;
        // What it does is not done yet. Its icon turns.
        isLoading?: boolean;
        action?: never;
      }
  );

function RowStart({
  icon,
  leading,
  isLoading,
}: {
  icon: IconName | undefined;
  leading: ReactNode;
  isLoading: boolean;
}) {
  if (isLoading) return <Spinner />;
  return leading ?? (icon && <Icon name={icon} />);
}

function RowEnd({
  value,
  isValueMuted = false,
  badge,
}: Pick<ListRowBasics, "value" | "isValueMuted" | "badge">) {
  if (value === undefined && badge === undefined) return null;
  return (
    <span className="grid max-w-1/2 justify-items-end gap-1 text-end wrap-anywhere tabular-nums">
      {value !== undefined && (
        <span className={isValueMuted ? "text-text-muted" : "font-bold"}>{value}</span>
      )}
      {badge}
    </span>
  );
}

// Inside a ListGroup.
export function ListRow({
  title,
  help,
  icon,
  leading,
  value,
  isValueMuted,
  badge,
  action,
  onClick,
  hasArrow = false,
  isCommand = false,
  isChosen = false,
  isLoading = false,
}: ListRowProps) {
  const color = isCommand ? "text-brand-text" : "text-text";
  const look = `joined-corners flex min-h-16 w-full items-center gap-3.5 bg-surface px-4 py-2.5 text-start ${color}`;
  const content = (
    <>
      <RowStart icon={icon} leading={leading} isLoading={isLoading} />
      <span className="grid min-w-0 flex-1">
        <span className="font-bold wrap-anywhere">{title}</span>
        {help && <span className="text-sm wrap-anywhere text-text-muted">{help}</span>}
      </span>
      <RowEnd value={value} isValueMuted={isValueMuted} badge={badge} />
      {action && <span className="-me-3">{action}</span>}
      {hasArrow && <Icon name="chevron_right" />}
      {isChosen && (
        <span className="text-brand-text">
          <Icon name="check" />
        </span>
      )}
    </>
  );

  return (
    <li>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-current={isChosen}
          aria-busy={isLoading || undefined}
          className={`pressable focus-ring ${look}`}
        >
          {content}
        </button>
      ) : (
        <div className={look}>{content}</div>
      )}
    </li>
  );
}
