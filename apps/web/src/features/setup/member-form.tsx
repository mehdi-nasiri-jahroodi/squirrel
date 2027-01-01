import { useTranslation } from "@squirrel/i18n";
import { memberTypeSchema, type NewMember } from "@squirrel/schemas";
import { ResponsiveOverlay, SegmentedControl } from "@squirrel/ui";
import { useId } from "react";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { useOpening } from "../../shared/form/use-opening";
import { memberFormSchema } from "./form-schemas";

type MemberFormProps = {
  isOpen: boolean;
  onClose: () => void;
  // The person who sets up the home changes only the name.
  myName?: string;
  onSave: (member: NewMember) => void;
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
    onSubmit: ({ value }) => {
      onSave(memberFormSchema.parse(value));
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
        title={isMe ? t("setup.me.title") : t("setup.add_member.title")}
        actions={
          <form.SaveButton formId={formId}>
            {isMe ? t("setup.my_name.action") : t("setup.member.action")}
          </form.SaveButton>
        }
      >
        <form.Form id={formId}>
          <form.AppField name="displayName">
            {(field) => (
              <field.TextField label={t("setup.member.label")} autoComplete="off" autoFocus />
            )}
          </form.AppField>
          {!isMe && (
            <form.AppField name="type">
              {(field) => (
                <SegmentedControl
                  label={t("setup.member_type.label")}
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
