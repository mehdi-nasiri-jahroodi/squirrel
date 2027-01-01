import { useTranslation } from "@squirrel/i18n";
import { memberTypeSchema, type NewMember } from "@squirrel/schemas";
import { ResponsiveOverlay, SegmentedControl } from "@squirrel/ui";
import { useId } from "react";
import { checkOnSave, useAppForm } from "./form/use-app-form";
import { useOpening } from "./form/use-opening";
import { memberFormSchema } from "./member-form-schema";
import { useErrorText } from "./use-error-text";

type MemberFormProps = {
  isOpen: boolean;
  onClose: () => void;
  // The person who sets up the home changes only the name.
  myName?: string;
  // The form closes when this is done, and stays open with a message when it fails.
  onSave: (member: NewMember) => unknown;
};

export function MemberForm({ isOpen, onClose, ...rest }: MemberFormProps) {
  const { opening, close } = useOpening(isOpen, onClose);
  return <OpenMemberForm key={opening} isOpen={isOpen} onClose={close} {...rest} />;
}

function OpenMemberForm({ isOpen, onClose, myName, onSave }: MemberFormProps) {
  const { t } = useTranslation();
  const formId = useId();
  const isMe = myName !== undefined;
  const startingValues: NewMember = { displayName: myName ?? "", type: "adult" };
  const form = useAppForm({
    defaultValues: startingValues,
    validationLogic: checkOnSave,
    validators: { onDynamic: memberFormSchema },
    onSubmit: async ({ value }) => {
      await onSave(memberFormSchema.parse(value));
      onClose();
    },
  });

  return (
    <form.AppForm>
      <ResponsiveOverlay
        phone="sheet"
        web="small"
        isOpen={isOpen}
        onClose={onClose}
        title={isMe ? t("setup.me.title") : t("common.add_member.title")}
        actions={
          <form.SaveButton formId={formId}>
            {isMe ? t("setup.my_name.action") : t("common.add_member.action")}
          </form.SaveButton>
        }
      >
        <form.Form id={formId} describeFailure={useErrorText()}>
          <form.AppField name="displayName">
            {(field) => (
              <field.TextField label={t("common.member_name.label")} autoComplete="off" autoFocus />
            )}
          </form.AppField>
          {!isMe && (
            <form.AppField name="type">
              {(field) => (
                <SegmentedControl
                  label={t("common.member_type.label")}
                  value={field.state.value}
                  onChange={field.handleChange}
                  options={memberTypeSchema.options.map((type) => ({
                    value: type,
                    label: t(`member_type.${type}`),
                  }))}
                />
              )}
            </form.AppField>
          )}
        </form.Form>
      </ResponsiveOverlay>
    </form.AppForm>
  );
}
