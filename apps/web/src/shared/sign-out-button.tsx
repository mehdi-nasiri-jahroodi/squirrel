import { useSignOut } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Button } from "@squirrel/ui";
import { useFailureToast } from "./use-failure-toast";

type SignOutButtonProps = {
  // "Sign out" if left out.
  label?: string;
};

export function SignOutButton({ label }: SignOutButtonProps) {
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
      {label ?? t("common.sign_out.action")}
    </Button>
  );
}
