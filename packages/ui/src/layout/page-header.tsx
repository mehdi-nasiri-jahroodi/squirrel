import { useTranslation } from "@squirrel/i18n";
import type { ReactNode } from "react";
import { IconButton } from "../actions/icon-button";
import { Icon } from "../icons/icon";

type TitleButton =
  | { onTitleClick?: never; isTitleOpen?: never }
  // The title opens something, such as the choice of a month.
  | { onTitleClick: () => void; isTitleOpen: boolean };

export type PageHeaderProps = TitleButton & {
  title: string;
  onBack?: () => void;
  // Beside the title, such as the arrows for one month back and forward.
  titleActions?: ReactNode;
  // At the end of the row.
  actions?: ReactNode;
};

export function PageHeader({
  title,
  onBack,
  onTitleClick,
  isTitleOpen,
  titleActions,
  actions,
}: PageHeaderProps) {
  const { t } = useTranslation();

  return (
    // With a long title, the actions move into a row of their own.
    <div className="flex min-h-12 flex-wrap items-center gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {onBack && (
          <span className="-ms-3">
            <IconButton icon="arrow_back" label={t("ui.back.action")} onClick={onBack} />
          </span>
        )}
        <h1 className="min-w-0 text-3xl font-bold tracking-tight font-stretch-112% wrap-anywhere md:text-4xl">
          {onTitleClick ? (
            <button
              type="button"
              aria-expanded={isTitleOpen}
              onClick={onTitleClick}
              className="pressable focus-ring flex min-h-11 items-center gap-1 rounded-md text-start"
            >
              {title}
              <Icon name="arrow_drop_down" size={32} />
            </button>
          ) : (
            title
          )}
        </h1>
      </div>
      {titleActions}
      {actions && <div className="ms-auto flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
