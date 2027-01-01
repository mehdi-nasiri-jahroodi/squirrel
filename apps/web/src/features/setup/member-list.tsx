import { useTranslation } from "@squirrel/i18n";
import { MAX_MEMBERS, type NewMember } from "@squirrel/schemas";
import { Avatar, Icon, IconButton, ListGroup, ListRow } from "@squirrel/ui";
import { type MouseEvent, useState } from "react";
import { MemberForm } from "./member-form";

type MemberListProps = {
  myName: string;
  onMyNameChange: (name: string) => void;
  others: NewMember[];
  onOthersChange: (others: NewMember[]) => void;
};

// Nothing is saved here. The form sends everyone together.
export function MemberList({ myName, onMyNameChange, others, onOthersChange }: MemberListProps) {
  const { t } = useTranslation();
  const [openForm, setOpenForm] = useState<"me" | "new" | null>(null);
  const closeForm = () => setOpenForm(null);

  function remove(event: MouseEvent, position: number) {
    // The button is about to leave, and the focus would be lost with it.
    event.currentTarget.closest<HTMLElement>("[role=group]")?.focus();
    onOthersChange(others.filter((_, index) => index !== position));
  }

  return (
    <>
      <ListGroup>
        <ListRow
          leading={<Avatar name={myName} />}
          title={myName}
          help={t("setup.me.help")}
          hasArrow
          onClick={() => setOpenForm("me")}
        />
        {others.map(({ displayName, type }, index) => (
          <ListRow
            // Two members may have the same name, and no row keeps anything of its own.
            key={index}
            leading={<Avatar name={displayName} />}
            title={displayName}
            help={t(`member_type.${type}`)}
            action={
              <IconButton
                icon="close"
                label={t("setup.remove_member.action", { name: displayName })}
                onClick={(event) => remove(event, index)}
              />
            }
          />
        ))}
        {others.length < MAX_MEMBERS - 1 && (
          <ListRow
            // As wide as an Avatar, so all names start at the same place.
            leading={
              <span className="grid w-10 shrink-0 place-items-center">
                <Icon name="add" />
              </span>
            }
            title={t("setup.add_member.action")}
            isCommand
            onClick={() => setOpenForm("new")}
          />
        )}
      </ListGroup>
      <MemberForm
        isOpen={openForm === "me"}
        onClose={closeForm}
        myName={myName}
        onSave={({ displayName }) => onMyNameChange(displayName)}
      />
      <MemberForm
        isOpen={openForm === "new"}
        onClose={closeForm}
        onSave={(member) => onOthersChange([...others, member])}
      />
    </>
  );
}
