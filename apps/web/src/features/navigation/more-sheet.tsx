import { type Me, useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { BottomSheet, ListGroup, ListRow } from "@squirrel/ui";
import { useNavigate } from "@tanstack/react-router";
import { useSignOutAction } from "../../shared/use-sign-out-action";

type MoreSheetProps = {
  home: Me["households"][number];
  isPeopleOpen: boolean;
  isOpen: boolean;
  onClose: () => void;
};

// What has no place in the bar of a phone.
export function MoreSheet({ home, isPeopleOpen, isOpen, onClose }: MoreSheetProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signOut, isPending } = useSignOutAction();
  const hasOneHome = useMe().data?.households.length === 1;

  function openPeople() {
    // Another page takes the sheet with it. Closing it as well would take two steps in the history.
    if (isPeopleOpen) onClose();
    else void navigate({ to: "/homes/$householdId/people", params: { householdId: home.id } });
  }

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={t("navigation.more.title")}>
      <ListGroup>
        <ListRow
          icon="group"
          title={t("navigation.people.action")}
          value={home.memberCount}
          isValueMuted
          hasArrow
          onClick={openPeople}
        />
        {/* With more homes, this stands in the list of homes. */}
        {hasOneHome && (
          <ListRow
            icon="add"
            title={t("homes.new.action")}
            onClick={() => void navigate({ to: "/setup" })}
          />
        )}
        <ListRow
          icon="logout"
          title={t("common.sign_out.action")}
          isLoading={isPending}
          onClick={signOut}
        />
      </ListGroup>
    </BottomSheet>
  );
}
