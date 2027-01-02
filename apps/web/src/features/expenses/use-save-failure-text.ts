import { UnclearSaveError } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { useErrorText } from "../../shared/use-error-text";
import { needsAMinute } from "./needs-a-minute";

// What a form says when a new expense was not saved, or when nobody knows whether it was.
export function useSaveFailureText() {
  const { t } = useTranslation();
  const readErrorText = useErrorText();

  return (cause: unknown) => {
    if (!(cause instanceof UnclearSaveError)) return readErrorText(cause);
    return needsAMinute(cause)
      ? t("expense_form.unclear_wait.error")
      : t("expense_form.unclear.error");
  };
}
