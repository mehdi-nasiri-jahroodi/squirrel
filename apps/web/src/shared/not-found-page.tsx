import { useTranslation } from "@squirrel/i18n";
import { PageHeader } from "@squirrel/ui";
import { AppLink } from "./app-link";
import { Page } from "./page";

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <Page title={t("not_found.page.title")}>
      <PageHeader title={t("not_found.page.title")} />
      <p className="text-text-muted">{t("not_found.page.text")}</p>
      <p>
        <AppLink to="/">{t("not_found.start.action")}</AppLink>
      </p>
    </Page>
  );
}
