import { useCreateHousehold, useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { setupFormSchema } from "./form-schemas";
import { buildStartingValues } from "./starting-values";

export function useSetupForm(deviceTimeZone: string, hasHome: boolean) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  // Stays the same for every try of this form, so the home is saved only once.
  const [id] = useState(() => crypto.randomUUID());
  const navigate = useNavigate();
  const { mutateAsync: createHousehold } = useCreateHousehold();

  // Without an entry in the history, so the back button does not lead to this form again.
  const openHome = () =>
    void navigate({ to: "/homes/$householdId", params: { householdId: id }, replace: true });

  return useAppForm({
    defaultValues: buildStartingValues(
      // A second home starts without a name, so nobody gets two with the same one.
      hasHome ? "" : t("setup.home_name.text"),
      me?.name ?? "",
      deviceTimeZone,
    ),
    validationLogic: checkOnSave,
    validators: { onDynamic: setupFormSchema },
    onSubmit: async ({ value }) => {
      await createHousehold(
        { id, ...setupFormSchema.parse(value) },
        // Called only while this page is still open. Someone who has left it stays where they are.
        { onSuccess: openHome },
      );
    },
  });
}
