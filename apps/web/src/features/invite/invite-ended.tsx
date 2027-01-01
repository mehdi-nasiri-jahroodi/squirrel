import { useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Button, PageHeader } from "@squirrel/ui";
import { useNavigate } from "@tanstack/react-router";
import { Page } from "../../shared/page";

// The same for every link that does not work, so it tells nothing about a home.
export function InviteEnded() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isSignedIn = Boolean(useMe().data);

  return (
    <Page title={t("invite.ended.title")}>
      <PageHeader title={t("invite.ended.title")} />
      <p className="text-text-muted">
        {t("invite.ended.text")} {!isSignedIn && t("invite.ended_signed_out.text")}
      </p>
      <Button size="large" onClick={() => void navigate({ to: isSignedIn ? "/" : "/sign-in" })}>
        {isSignedIn ? t("invite.start.action") : t("invite.sign_in.action")}
      </Button>
    </Page>
  );
}
