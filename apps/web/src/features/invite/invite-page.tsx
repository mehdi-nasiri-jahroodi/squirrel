import { useMe, useReceivedInvite } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Navigate, useLocation } from "@tanstack/react-router";
import { type ComponentProps, useEffect, useEffectEvent, useState } from "react";
import { LoadState } from "../../shared/load-state";
import { Page } from "../../shared/page";
import { useErrorText } from "../../shared/use-error-text";
import { InviteEnded } from "./invite-ended";
import { AlreadyInHome, OpenInvite } from "./open-invite";
import { forgetInvite, rememberInvite } from "./waiting-invite";

function Loading({
  load,
}: Pick<ComponentProps<typeof LoadState>, "load"> & { load: { error: unknown } }) {
  const { t } = useTranslation();
  const readErrorText = useErrorText();

  return (
    <Page title={t("invite.page.title")}>
      <LoadState errorText={readErrorText(load.error) ?? t("error.internal_error")} load={load} />
    </Page>
  );
}

// After joining, and when the old message is used to open the app.
function Joined({ householdId }: { householdId: string }) {
  const me = useMe();
  // Failures from before joining, for example in the background, say nothing about this try.
  const [earlierFailures] = useState(me.errorUpdateCount);
  const isInList = me.data?.households.some(({ id }) => id === householdId);
  // The list on this device can be older than joining. A page of a home needs it.
  const loadHomes = useEffectEvent(() => {
    if (!isInList) void me.refetch();
  });
  useEffect(() => loadHomes(), []);

  if (!isInList)
    return <Loading load={{ ...me, errorUpdateCount: me.errorUpdateCount - earlierFailures }} />;
  // Without an entry in the history, so the back button does not lead to the used link.
  return <Navigate to="/homes/$householdId" params={{ householdId }} replace />;
}

function Invite({ secret }: { secret: string }) {
  const { data: me } = useMe();
  const invite = useReceivedInvite(secret, me?.id);
  const hasEnded = invite.error?.code === "invite_ended";
  const status = hasEnded ? "ended" : invite.data?.status;

  // Only an open invite waits. Any other would lead here again at every start of the app.
  useEffect(() => {
    if (status === "open") rememberInvite(secret);
    else if (status) forgetInvite();
  }, [status, secret]);

  if (hasEnded) return <InviteEnded />;
  if (!invite.data) return <Loading load={invite} />;
  if (invite.data.status === "joined") return <Joined householdId={invite.data.householdId} />;
  if (invite.data.status === "already_in_household") return <AlreadyInHome invite={invite.data} />;
  return <OpenInvite secret={secret} invite={invite.data} />;
}

// What an invite link leads to. The secret stays in the address, because the browser of a messaging
// app can then hand the whole link to another one, where Google works.
export function InvitePage() {
  // While another page opens, the address is already the new one and holds no secret.
  const secret = useLocation({
    select: ({ pathname, hash }) => (pathname.startsWith("/invite") ? hash : undefined),
  });
  if (secret === undefined) return null;
  return <Invite key={secret} secret={secret} />;
}
