import { useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Avatar, ListGroup, ListRow, ResponsivePopover } from "@squirrel/ui";
import { useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { AddRow } from "../../shared/add-row";

type HomeSwitcherProps = {
  openHomeId: string;
  // The button with the name of the home.
  trigger: ReactElement;
};

export function HomeSwitcher({ openHomeId, trigger }: HomeSwitcherProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const homes = useMe().data?.households ?? [];

  function open(householdId: string) {
    // Another page takes the list with it. Closing it as well would take two steps in the history
    // of a phone at the same moment.
    if (householdId === openHomeId) setIsOpen(false);
    else void navigate({ to: "/homes/$householdId", params: { householdId } });
  }

  return (
    <ResponsivePopover
      title={t("homes.list.title")}
      trigger={trigger}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
    >
      <ListGroup>
        {homes.map(({ id, name, role, memberCount: count }) => (
          <ListRow
            key={id}
            leading={<Avatar name={name} />}
            title={name}
            help={
              role === "owner"
                ? t("homes.owner.text", { count })
                : t("homes.editor.text", { count })
            }
            isChosen={id === openHomeId}
            onClick={() => open(id)}
          />
        ))}
        <AddRow title={t("homes.new.action")} onClick={() => void navigate({ to: "/setup" })} />
      </ListGroup>
    </ResponsivePopover>
  );
}
