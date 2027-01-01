import type { Household } from "@squirrel/api-client";
import { formatDay, useTranslation } from "@squirrel/i18n";
import { Avatar, Button, IconButton, ListRow, Menu } from "@squirrel/ui";

export type Person = Household["members"][number];

function useDescription({ isMe, role, type, invitedUntil }: Person) {
  const { t, i18n } = useTranslation();
  if (role === "owner") return isMe ? t("people.me_owner.label") : t("people.owner.label");
  if (role === "editor") return isMe ? t("people.me_editor.label") : t("people.editor.label");
  if (invitedUntil) {
    return t("people.invited.label", { day: formatDay(new Date(invitedUntil), i18n.language) });
  }
  return t("people.no_login.label", { type: t(`member_type.${type}`) });
}

type PersonRowProps = {
  person: Person;
  // Only the owner changes who is in the home.
  canChange: boolean;
  onInvite: () => void;
  onRemoveAccess: () => void;
};

export function PersonRow({ person, canChange, onInvite, onRemoveAccess }: PersonRowProps) {
  const { t } = useTranslation();
  const { displayName: name, role, type, invitedUntil } = person;
  const shared = {
    leading: <Avatar name={name} />,
    title: name,
    help: useDescription(person),
  };

  if (canChange && role === "editor") {
    return (
      <ListRow
        {...shared}
        action={
          <Menu
            trigger={<IconButton icon="more_horiz" label={t("people.more.label", { name })} />}
            options={[{ label: t("people.remove_access.action"), onSelect: onRemoveAccess }]}
          />
        }
      />
    );
  }
  if (canChange && invitedUntil) return <ListRow {...shared} hasArrow onClick={onInvite} />;
  if (canChange && role === null && type === "adult") {
    return (
      <ListRow
        {...shared}
        action={
          <Button variant="text" aria-label={t("people.invite.help", { name })} onClick={onInvite}>
            {t("people.invite.action")}
          </Button>
        }
      />
    );
  }
  return <ListRow {...shared} />;
}
