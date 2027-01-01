import { useTranslation } from "@squirrel/i18n";

// Between signing in with Google and with an email address.
export function OrLine() {
  const { t } = useTranslation();
  return (
    <p className="flex items-center gap-3 text-sm text-text-muted before:h-px before:flex-1 before:bg-track after:h-px after:flex-1 after:bg-track">
      {t("common.or.label")}
    </p>
  );
}
