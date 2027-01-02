import { useTranslation } from "@squirrel/i18n";
import type { ReactElement, ReactNode } from "react";
import { IconButton } from "../actions/icon-button";
import { Icon } from "../icons/icon";

type TitleButton =
  | { onTitleClick?: never; isTitleOpen?: never; titleMenu?: never }
  // The title opens something, such as the choice of a month.
  | { onTitleClick: () => void; isTitleOpen: boolean; titleMenu?: never }
  // The same for something placed beside the title. It gets the title as its button.
  | {
      titleMenu: (button: ReactElement) => ReactNode;
      onTitleClick?: never;
      isTitleOpen?: never;
    };

export type PageHeaderProps = TitleButton & {
  title: ReactNode;
  // A second button above the title, such as the name of the home. Only on a phone, because the
  // TopBar holds it in a wider window.
  above?: { title: string; menu: (button: ReactElement) => ReactNode };
  onBack?: () => void;
  // Beside the title, such as the arrows for one month back and forward.
  titleActions?: ReactNode;
  // At the end of the row.
  actions?: ReactNode;
};

export function PageHeader({
  title,
  above,
  onBack,
  onTitleClick,
  isTitleOpen,
  titleMenu,
  titleActions,
  actions,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const titleButton = (
    <button
      type="button"
      // Left out for a titleMenu, which adds its own. An undefined value here would replace it.
      {...(onTitleClick && { onClick: onTitleClick, "aria-expanded": isTitleOpen })}
      className="pressable focus-ring flex min-h-11 items-center gap-1 rounded-md text-start"
    >
      {title}
      <Icon name="arrow_drop_down" size={32} />
    </button>
  );

  const aboveButton = above && (
    <button
      type="button"
      className="pressable focus-ring flex min-h-11 max-w-full items-center rounded-md font-bold text-brand-text"
    >
      <span className="truncate">{above.title}</span>
      <Icon name="arrow_drop_down" />
    </button>
  );
  const row = (
    // With a long title, the actions move into a row of their own.
    <div className="flex min-h-12 flex-wrap items-center gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {onBack && (
          <span className="-ms-3">
            <IconButton icon="arrow_back" label={t("ui.back.action")} onClick={onBack} />
          </span>
        )}
        <h1 className="min-w-0 text-3xl font-bold tracking-tight font-stretch-112% wrap-anywhere md:text-4xl">
          {titleMenu?.(titleButton) ?? (onTitleClick ? titleButton : title)}
        </h1>
      </div>
      {titleActions}
      {actions && <div className="ms-auto flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );

  if (!aboveButton) return row;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      <div className="flex min-w-0 md:hidden">{above.menu(aboveButton)}</div>
      {row}
    </div>
  );
}
