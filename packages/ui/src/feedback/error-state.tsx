import { useTranslation } from "@squirrel/i18n";
import { Button } from "../actions/button";
import { Icon } from "../icons/icon";

export type ErrorStateProps = {
  // What failed, such as "The expenses could not be loaded."
  text: string;
  onRetry: () => void;
  isRetrying?: boolean;
};

export function ErrorState({ text, onRetry, isRetrying = false }: ErrorStateProps) {
  const { t } = useTranslation();

  return (
    <div className="grid justify-items-center gap-4 px-4 py-10 text-center">
      <span className="text-status-over">
        <Icon name="error" size={48} />
      </span>
      {/* Hidden while it tries again, so a second failure is announced too. */}
      <p role="alert" className="w-full max-w-sm wrap-anywhere">
        <span aria-hidden={isRetrying}>{text}</span>
      </p>
      <Button variant="tonal" icon="refresh" isLoading={isRetrying} onClick={onRetry}>
        {t("ui.try_again.action")}
      </Button>
    </div>
  );
}
