import { useStartGoogleSignIn } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Button, useToast } from "@squirrel/ui";
import { useSignInErrorText } from "./use-sign-in-error-text";
// From Google's own download. Its rules forbid other colors, so this is no Icon.
import googleLogo from "./google-g.png";

export function GoogleButton() {
  const { t } = useTranslation();
  const { mutate: start, isPending } = useStartGoogleSignIn();
  const showToast = useToast();
  const readErrorText = useSignInErrorText();

  const continueWithGoogle = () =>
    start(undefined, {
      onSuccess: (address) => window.location.assign(address),
      onError: (cause) => showToast({ title: readErrorText(cause) ?? t("common.google.error") }),
    });

  return (
    <Button variant="outlined" size="large" isLoading={isPending} onClick={continueWithGoogle}>
      {!isPending && <img src={googleLogo} alt="" className="size-5" />}
      <span className="text-text">{t("common.google.action")}</span>
    </Button>
  );
}
