import { type Household, useRemoveAccess } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { ConfirmDialog } from "@squirrel/ui";
import { useFailureToast } from "../../shared/use-failure-toast";
import type { Person } from "./person-row";

type RemoveAccessDialogProps = {
  home: Pick<Household, "id" | "name">;
  person: Person;
  isOpen: boolean;
  onClose: () => void;
};

export function RemoveAccessDialog({ home, person, isOpen, onClose }: RemoveAccessDialogProps) {
  const { t } = useTranslation();
  const { mutate: removeAccess, isPending } = useRemoveAccess(home.id);
  const sayWhatFailed = useFailureToast();
  const name = person.displayName;

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("people.remove_access.title", { name })}
      description={t("people.remove_access.text", { name, home: home.name })}
      confirmLabel={t("people.remove_access.action")}
      isDestructive
      isLoading={isPending}
      onConfirm={() => removeAccess(person.id, { onSuccess: onClose, onError: sayWhatFailed })}
    />
  );
}
