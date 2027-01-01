import { useTranslation } from "@squirrel/i18n";
import { useToast } from "@squirrel/ui";
import { useErrorText } from "./use-error-text";

// For a button without a form around it: says what failed in a short message.
export function useFailureToast() {
  const { t } = useTranslation();
  const showToast = useToast();
  const readErrorText = useErrorText();
  return (cause: unknown) =>
    showToast({ title: readErrorText(cause) ?? t("error.internal_error") });
}
