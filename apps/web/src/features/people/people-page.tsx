import { type Household, useAddMember, useHousehold } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Button, ListGroup, PageHeader } from "@squirrel/ui";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LoadState } from "../../shared/load-state";
import { MemberForm } from "../../shared/member-form";
import { useOpenHome } from "../../shared/open-home";
import { Page } from "../../shared/page";
import { useGoBack } from "../../shared/use-go-back";
import { InviteOverlay } from "./invite-overlay";
import { type Person, PersonRow } from "./person-row";
import { RemoveAccessDialog } from "./remove-access-dialog";

// The ID is new for every opening. It is also the ID of someone who is added, so trying again after
// a lost answer adds nobody twice.
type Opened =
  | { kind: "invite"; id: string; person?: Person }
  | { kind: "add"; id: string }
  | { kind: "remove_access"; id: string; person: Person };

function People({ home }: { home: Household }) {
  const { t } = useTranslation();
  const isOwner = home.members.some(({ isMe, role }) => isMe && role === "owner");
  const { mutateAsync: addMember } = useAddMember(home.id);
  // What was open stays, so its content is there while it moves out of view.
  const [opened, setOpened] = useState<Opened | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const shell = {
    isOpen: openId !== null && openId === opened?.id,
    // A slow save closes only what it was started in, not what was opened since.
    onClose: () => setOpenId((current) => (current === opened?.id ? null : current)),
  };

  function open(next: Opened) {
    setOpened(next);
    setOpenId(next.id);
  }

  return (
    <>
      <ListGroup>
        {home.members.map((person) => (
          <PersonRow
            key={person.id}
            person={person}
            canChange={isOwner}
            onInvite={() => open({ kind: "invite", id: crypto.randomUUID(), person })}
            onRemoveAccess={() => open({ kind: "remove_access", id: crypto.randomUUID(), person })}
          />
        ))}
      </ListGroup>
      {isOwner && (
        <div className="grid gap-3">
          <Button
            size="large"
            icon="add"
            onClick={() => open({ kind: "invite", id: crypto.randomUUID() })}
          >
            {t("people.invite_someone.action")}
          </Button>
          <Button
            size="large"
            variant="tonal"
            onClick={() => open({ kind: "add", id: crypto.randomUUID() })}
          >
            {t("people.add.action")}
          </Button>
          <p className="text-center text-sm text-text-muted">{t("people.add.help")}</p>
        </div>
      )}
      {opened?.kind === "invite" && (
        <InviteOverlay
          key={opened.id}
          home={home}
          person={opened.person}
          newId={opened.id}
          {...shell}
        />
      )}
      {opened?.kind === "add" && (
        <MemberForm
          key={opened.id}
          onSave={(member) => addMember({ id: opened.id, ...member })}
          {...shell}
        />
      )}
      {opened?.kind === "remove_access" && (
        <RemoveAccessDialog key={opened.id} home={home} person={opened.person} {...shell} />
      )}
    </>
  );
}

function PeopleOfHome({ householdId }: { householdId: string }) {
  const { t } = useTranslation();
  const home = useHousehold(householdId);
  if (!home.data) return <LoadState errorText={t("people.page.error")} load={home} />;
  return <People home={home.data} />;
}

export function PeoplePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const home = useOpenHome();
  const goBack = useGoBack(
    () => home && navigate({ to: "/homes/$householdId", params: { householdId: home.id } }),
  );
  // For the moment between signing out and the sign-in page.
  if (!home) return null;

  return (
    <Page title={t("people.page.title")} width="in_frame_narrow">
      <div className="grid gap-1">
        <PageHeader title={t("people.page.title")} onBack={goBack} />
        <p className="text-text-muted">{home.name}</p>
      </div>
      <PeopleOfHome householdId={home.id} />
    </Page>
  );
}
