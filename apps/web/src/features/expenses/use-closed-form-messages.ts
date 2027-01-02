import { useTranslation } from "@squirrel/i18n";
import { useToast } from "@squirrel/ui";
import { useErrorText } from "../../shared/use-error-text";

// For a new expense whose form is closed, so nobody can try again there.
export function useClosedFormMessages() {
  const { t } = useTranslation();
  const showToast = useToast();
  const readErrorText = useErrorText();

  return {
    sayItMayBeSaved: () =>
      showToast({
        title: t("expense_form.may_be_saved.title"),
        text: t("expense_form.may_be_saved.text"),
      }),
    sayItIsNotSaved: (cause: unknown) => {
      const text = readErrorText(cause);
      showToast({ title: t("expense_form.not_saved.title"), ...(text && { text }) });
    },
  };
}
