import { useCreateHousehold, useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { setupFormSchema } from "./form-schemas";
import { buildStartingValues } from "./starting-values";

export function useSetupForm(deviceTimeZone: string) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const { mutateAsync: createHousehold } = useCreateHousehold();

  return useAppForm({
    defaultValues: buildStartingValues(t("setup.home_name.text"), me?.name ?? "", deviceTimeZone),
    validationLogic: checkOnSave,
    validators: { onDynamic: setupFormSchema },
    // Once the home exists, the router opens it. This is also so when only the answer was lost.
    onSubmit: async ({ value }) => {
      await createHousehold(setupFormSchema.parse(value));
    },
  });
}
