import { RequestError } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";

// The words for a failed request. Undefined for a mistake in our own code.
export function useErrorText() {
  const { t } = useTranslation();
  return (cause: unknown) => (cause instanceof RequestError ? t(`error.${cause.code}`) : undefined);
}
