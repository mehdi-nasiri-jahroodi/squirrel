import { type Invite, useCancelInvite } from "@squirrel/api-client";
import { formatDay, useTranslation } from "@squirrel/i18n";
import { Button, CopyField, useToast } from "@squirrel/ui";
import { useFailureToast } from "../../shared/use-failure-toast";

type CancelInviteButtonProps = {
  householdId: string;
  memberId: string;
  name: string;
  onDone: () => void;
};

// The person stays in the list.
export function CancelInviteButton({
  householdId,
  memberId,
  name,
  onDone,
}: CancelInviteButtonProps) {
  const { t } = useTranslation();
  const { mutateAsync: cancelInvite, isPending } = useCancelInvite(householdId);
  const showToast = useToast();
  const sayWhatFailed = useFailureToast();

  async function cancel() {
    // Says how it ended also when the overlay was closed in the meantime.
    try {
      await cancelInvite(memberId);
      onDone();
      showToast({ title: t("people.cancel_invite.text", { name }) });
    } catch (cause) {
      sayWhatFailed(cause);
    }
  }

  return (
    <Button variant="text" isLoading={isPending} onClick={() => void cancel()}>
      {t("people.cancel_invite.action")}
    </Button>
  );
}

// The part after "#" stays in the browser, so the secret is in no log on the way.
const buildLink = (secret: string) => `${location.origin}/invite#${secret}`;

// Closing the share window, or a second tap while it opens, is not a failure.
const isHarmless = (cause: unknown) =>
  cause instanceof DOMException && ["AbortError", "InvalidStateError"].includes(cause.name);

// The only moment the link can be seen. Our database does not know it.
export function InviteLink({ secret, expiresAt }: Pick<Invite, "secret" | "expiresAt">) {
  const { t, i18n } = useTranslation();
  const showToast = useToast();
  const link = buildLink(secret);

  async function share() {
    try {
      await navigator.share({ url: link });
    } catch (cause) {
      if (!isHarmless(cause)) showToast({ title: t("people.share.error") });
    }
  }

  return (
    <>
      <CopyField
        label={t("people.link.label")}
        value={link}
        help={t("people.link.help", { day: formatDay(new Date(expiresAt), i18n.language) })}
      />
      {/* Not every browser has a share window. */}
      {"share" in navigator && (
        <Button size="large" onClick={() => void share()}>
          {t("people.share.action")}
        </Button>
      )}
    </>
  );
}
