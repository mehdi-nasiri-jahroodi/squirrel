import { useTranslation } from "@squirrel/i18n";
import { Button } from "@squirrel/ui";
import { useSignOutAction } from "./use-sign-out-action";

type SignOutButtonProps = {
  // "Sign out" if left out.
  label?: string;
};

export function SignOutButton({ label }: SignOutButtonProps) {
  const { t } = useTranslation();
  const { signOut, isPending } = useSignOutAction();

  return (
    <Button variant="text" icon="logout" isLoading={isPending} onClick={signOut}>
      {label ?? t("common.sign_out.action")}
    </Button>
  );
}
