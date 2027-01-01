import { RequestError } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { useErrorText } from "../../shared/use-error-text";

// Checking a password can need more computing time than Cloudflare allows. Google does not.
export function useSignInErrorText() {
  const { t } = useTranslation();
  const readErrorText = useErrorText();
  return (cause: unknown) =>
    cause instanceof RequestError && cause.code === "service_busy"
      ? t("common.sign_in.error")
      : readErrorText(cause);
}
