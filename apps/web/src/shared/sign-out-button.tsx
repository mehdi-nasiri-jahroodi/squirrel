import { useSignOut } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Button } from "@squirrel/ui";
import { useFailureToast } from "./use-failure-toast";

export function SignOutButton() {
  const { t } = useTranslation();
  const { mutate: signOut, isPending } = useSignOut();
  const sayWhatFailed = useFailureToast();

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
