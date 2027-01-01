import { useMe, useSignOut } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Button, PageHeader, useToast } from "@squirrel/ui";
import { Page } from "../../shared/page";
import { useErrorText } from "../../shared/use-error-text";

// Only the way out, until step 5 of Phase 3 brings the setup and the home.
export function HomePage() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const { mutate: signOut, isPending } = useSignOut();
  const showToast = useToast();
  const readErrorText = useErrorText();
  const sayWhatFailed = (cause: unknown) =>
    showToast({ title: readErrorText(cause) ?? t("error.internal_error") });

  return (
    <Page title={t("home.page.title")}>
      <PageHeader title={me?.name ?? ""} />
      <p>{t("home.setup.text")}</p>
      <div>
        <Button
          variant="tonal"
          icon="logout"
          isLoading={isPending}
          onClick={() => signOut(undefined, { onError: sayWhatFailed })}
        >
          {t("home.sign_out.action")}
        </Button>
      </div>
    </Page>
  );
}
