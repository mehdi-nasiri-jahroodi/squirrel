import { useSignOut } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Button, useToast } from "@squirrel/ui";
import { useErrorText } from "./use-error-text";

export function SignOutButton() {
  const { t } = useTranslation();
  const { mutate: signOut, isPending } = useSignOut();
  const showToast = useToast();
  const readErrorText = useErrorText();
  const sayWhatFailed = (cause: unknown) =>
    showToast({ title: readErrorText(cause) ?? t("error.internal_error") });

  return (
    <Button
      variant="text"
      icon="logout"
      isLoading={isPending}
      onClick={() => signOut(undefined, { onError: sayWhatFailed })}
    >
      {t("common.sign_out.action")}
    </Button>
  );
}
