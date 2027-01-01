import { type Me, type ReceivedInvite, useAcceptInvite, useMe } from "@squirrel/api-client";
import { formatDay, useTranslation } from "@squirrel/i18n";
import { Button } from "@squirrel/ui";
import { useNavigate } from "@tanstack/react-router";
import { AppLink } from "../../shared/app-link";
import { BrandLayout } from "../../shared/brand-layout";
import { GoogleButton } from "../../shared/google-button";
import { OrLine } from "../../shared/or-line";
import { SignOutButton } from "../../shared/sign-out-button";
import { useFailureToast } from "../../shared/use-failure-toast";
import { forgetInvite } from "./waiting-invite";

type InviteOf<Status> = Extract<ReceivedInvite, { status: Status }>;

function WaysToSignIn({ expiresAt }: { expiresAt: string }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  return (
    <>
      <GoogleButton />
      <OrLine />
      <Button size="large" variant="tonal" onClick={() => void navigate({ to: "/register" })}>
        {t("invite.register.action")}
      </Button>
      <p className="text-center text-text-muted">
        {t("invite.sign_in.text")} <AppLink to="/sign-in">{t("sign_in.form.action")}</AppLink>
      </p>
      <p className="text-center text-sm text-text-muted">
        {t("invite.expiry.text", { day: formatDay(new Date(expiresAt), i18n.language) })}
      </p>
    </>
  );
}

// For a link that was opened with the wrong account.
function Account({ name }: Pick<Me, "name">) {
  const { t } = useTranslation();
  return (
    <p className="flex flex-wrap items-center justify-center text-center text-text-muted">
      {t("invite.account.text", { name })}
      <SignOutButton label={t("invite.account.action")} />
    </p>
  );
}

type JoinProps = { secret: string; homeName: string; me: Me };

function Join({ secret, homeName, me }: JoinProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { mutateAsync: accept, isPending } = useAcceptInvite(secret, me.id);
  const sayWhatFailed = useFailureToast();
  const [firstHome] = me.households;

  function leave() {
    forgetInvite();
    void navigate({ to: "/" });
  }

  return (
    <>
      <Button size="large" isLoading={isPending} onClick={() => void accept().catch(sayWhatFailed)}>
        {t("invite.join.action", { home: homeName })}
      </Button>
      {firstHome && (
        <p className="text-center text-sm wrap-anywhere text-text-muted">
          {t("invite.other_homes.text", { count: me.households.length, home: firstHome.name })}
        </p>
      )}
      <Account name={me.name} />
      <Button variant="text" onClick={leave}>
        {t("invite.leave.action")}
      </Button>
    </>
  );
}

// Someone can join. Nothing happens before they say so.
export function OpenInvite({ secret, invite }: { secret: string; invite: InviteOf<"open"> }) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const { householdName: home, memberName: name, inviterName: inviter, expiresAt } = invite;
  const title = t("invite.open.title", { inviter, home });

  return (
    <BrandLayout pageTitle={title} headline={title} text={t("invite.open.text", { name })}>
      {me ? (
        <Join secret={secret} homeName={home} me={me} />
      ) : (
        <WaysToSignIn expiresAt={expiresAt} />
      )}
    </BrandLayout>
  );
}

// The link is for someone else, for example when the owner tries it.
export function AlreadyInHome({ invite }: { invite: InviteOf<"already_in_household"> }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const { householdId, householdName: home, memberName: name } = invite;
  const title = t("invite.already_in.title", { home });

  return (
    <BrandLayout pageTitle={title} headline={title} text={t("invite.already_in.text", { name })}>
      <Button
        size="large"
        onClick={() => void navigate({ to: "/homes/$householdId", params: { householdId } })}
      >
        {t("invite.open_home.action", { home })}
      </Button>
      {me && <Account name={me.name} />}
    </BrandLayout>
  );
}
