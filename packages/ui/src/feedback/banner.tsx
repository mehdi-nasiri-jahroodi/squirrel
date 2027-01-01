import { useTranslation } from "@squirrel/i18n";
import type { ReactNode } from "react";
import { IconButton } from "../actions/icon-button";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";

export type BannerProps = {
  icon: IconName;
  title: string;
  text?: string;
  // One button.
  action?: ReactNode;
  // Leave it out for a banner that stays until its reason is gone. The screen moves the focus.
  onClose?: () => void;
};

export function Banner({ icon, title, text, action, onClose }: BannerProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-start gap-3.5 rounded-lg bg-brand-tint px-4 py-3 text-on-brand-tint md:items-center">
      <span className="py-2.5">
        <Icon name={icon} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2 md:flex-row md:items-center md:gap-4">
        <div className="grid min-h-11 flex-1 content-center">
          <p className="font-bold wrap-anywhere">{title}</p>
          {text && <p className="text-sm wrap-anywhere">{text}</p>}
        </div>
        {action}
      </div>
      {onClose && (
        <span className="-me-2">
          <IconButton icon="close" label={t("ui.hide.action", { title })} onClick={onClose} />
        </span>
      )}
    </div>
  );
}
