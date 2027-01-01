import { type Household, type Invite, useCreateInvite } from "@squirrel/api-client";
import { formatDay, useTranslation } from "@squirrel/i18n";
import { Button, ResponsiveOverlay } from "@squirrel/ui";
import { useId, useState } from "react";
import { z } from "zod";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { memberNameSchema } from "../../shared/member-form-schema";
import { useErrorText } from "../../shared/use-error-text";
import { useFailureToast } from "../../shared/use-failure-toast";
import { CancelInviteButton, InviteLink } from "./invite-link";
import type { Person } from "./person-row";

type NamedInvite = Invite & { name: string };
type StepProps = { householdId: string; onCreated: (invite: NamedInvite) => void };

const nameFormSchema = z.object({ displayName: memberNameSchema });

// Someone who is not in the list yet. Creating the link also adds them.
function NewPersonStep({ householdId, newId, onCreated }: StepProps & { newId: string }) {
  const { t } = useTranslation();
  const formId = useId();
  const { mutateAsync: createInvite } = useCreateInvite(householdId);
  const form = useAppForm({
    defaultValues: { displayName: "" },
    validationLogic: checkOnSave,
    validators: { onDynamic: nameFormSchema },
    onSubmit: async ({ value }) => {
      const { displayName } = nameFormSchema.parse(value);
      await createInvite(
        { memberId: newId, displayName },
        { onSuccess: (invite) => onCreated({ ...invite, name: displayName }) },
      );
    },
  });

  return (
    <form.AppForm>
      <form.Form id={formId} describeFailure={useErrorText()}>
        <form.AppField name="displayName">
          {(field) => (
            <field.TextField label={t("common.member_name.label")} autoComplete="off" autoFocus />
          )}
        </form.AppField>
        <form.SaveButton formId={formId}>{t("people.create_link.action")}</form.SaveButton>
      </form.Form>
    </form.AppForm>
  );
}

// Someone in the list, with or without an open invite.
function KnownPersonStep({ householdId, person, onCreated }: StepProps & { person: Person }) {
  const { t } = useTranslation();
  const { mutateAsync: createInvite, isPending } = useCreateInvite(householdId);
  const sayWhatFailed = useFailureToast();
  const { id: memberId, displayName: name, invitedUntil } = person;

  // The promise also fails when the overlay was closed in the meantime, unlike onError.
  const create = () =>
    createInvite({ memberId }, { onSuccess: (invite) => onCreated({ ...invite, name }) }).catch(
      sayWhatFailed,
    );

  return (
    <Button size="large" isLoading={isPending} onClick={() => void create()}>
      {invitedUntil ? t("people.new_link.action") : t("people.create_link.action")}
    </Button>
  );
}

function useTexts(homeName: string, person: Person | undefined, invite: NamedInvite | null) {
  const { t, i18n } = useTranslation();
  if (invite) {
    return {
      title: t("people.invite.title", { name: invite.name }),
      description: t("people.link.text", { name: invite.name, home: homeName }),
    };
  }
  if (person?.invitedUntil) {
    const day = formatDay(new Date(person.invitedUntil), i18n.language);
    return {
      title: t("people.invited.title", { name: person.displayName }),
      description: t("people.invited.text", { day }),
    };
  }
  return {
    title: person
      ? t("people.invite.title", { name: person.displayName })
      : t("people.invite_someone.title"),
    description: t("people.invite.text", { home: homeName }),
  };
}

type InviteOverlayProps = {
  home: Pick<Household, "id" | "name">;
  // Nobody for someone new, who then gets this ID.
  person?: Person | undefined;
  newId: string;
  isOpen: boolean;
  onClose: () => void;
};

// One overlay for all steps, so the link appears where the button was.
export function InviteOverlay({ home, person, newId, isOpen, onClose }: InviteOverlayProps) {
  const [invite, setInvite] = useState<NamedInvite | null>(null);
  const openInvite =
    invite ?? (person?.invitedUntil ? { memberId: person.id, name: person.displayName } : null);

  return (
    <ResponsiveOverlay
      phone="sheet"
      web="small"
      isOpen={isOpen}
      onClose={onClose}
      {...useTexts(home.name, person, invite)}
    >
      <div className="grid gap-4">
        {invite && <InviteLink secret={invite.secret} expiresAt={invite.expiresAt} />}
        {!invite && person && (
          <KnownPersonStep householdId={home.id} person={person} onCreated={setInvite} />
        )}
        {!invite && !person && (
          <NewPersonStep householdId={home.id} newId={newId} onCreated={setInvite} />
        )}
        {openInvite && (
          <CancelInviteButton
            householdId={home.id}
            memberId={openInvite.memberId}
            name={openInvite.name}
            onDone={onClose}
          />
        )}
      </div>
    </ResponsiveOverlay>
  );
}
