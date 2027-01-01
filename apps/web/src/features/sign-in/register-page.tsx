import { RequestError, useRegister } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { MIN_PASSWORD_LENGTH } from "@squirrel/schemas";
import { ListGroup } from "@squirrel/ui";
import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { AppLink } from "../../shared/app-link";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { registerFormSchema } from "./form-schemas";
import { SignInLayout } from "./sign-in-layout";
import { useSignInErrorText } from "../../shared/use-sign-in-error-text";

const isEmailTaken = (cause: unknown) =>
  cause instanceof RequestError && cause.code === "email_taken";

function useRegisterForm() {
  const { mutateAsync: register } = useRegister();
  // Kept as typed, so the error leaves as soon as another address is typed.
  const [takenEmail, setTakenEmail] = useState<string | null>(null);

  const form = useAppForm({
    defaultValues: { name: "", email: "", password: "", repeatedPassword: "" },
    validationLogic: checkOnSave,
    validators: { onDynamic: registerFormSchema },
    onSubmit: async ({ value }) => {
      const { name, email, password } = registerFormSchema.parse(value);
      setTakenEmail(null);
      try {
        await register({ name, email, password });
      } catch (cause) {
        // At once, because the form then looks for the field with the error.
        if (isEmailTaken(cause)) flushSync(() => setTakenEmail(value.email));
        throw cause;
      }
    },
  });
  return { form, takenEmail };
}

export function RegisterPage() {
  const { t } = useTranslation();
  const formId = useId();
  const { form, takenEmail } = useRegisterForm();

  return (
    <SignInLayout title={t("register.form.title")} isCompact>
      <form.AppForm>
        <form.Form
          id={formId}
          describeFailure={useSignInErrorText()}
          findFailedField={(cause) => (isEmailTaken(cause) ? "email" : undefined)}
        >
          <ListGroup kind="fields">
            <form.AppField name="name">
              {(field) => <field.TextField label={t("register.name.label")} autoComplete="name" />}
            </form.AppField>
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label={t("common.email.label")}
                  kind="email"
                  autoComplete="email"
                  answerError={
                    field.state.value === takenEmail ? t("error.email_taken") : undefined
                  }
                />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.TextField
                  label={t("common.password.label")}
                  kind="password"
                  autoComplete="new-password"
                />
              )}
            </form.AppField>
            <form.AppField name="repeatedPassword">
              {(field) => (
                <field.TextField
                  label={t("register.repeat_password.label")}
                  kind="password"
                  autoComplete="new-password"
                />
              )}
            </form.AppField>
          </ListGroup>
          <p className="px-1 text-sm text-pretty text-text-muted">
            {t("register.password.help", { count: MIN_PASSWORD_LENGTH })}
          </p>
          <form.SaveButton formId={formId}>{t("register.form.action")}</form.SaveButton>
        </form.Form>
      </form.AppForm>
      <p className="text-center text-text-muted">
        {t("register.sign_in.text")} <AppLink to="/sign-in">{t("register.sign_in.action")}</AppLink>
      </p>
    </SignInLayout>
  );
}
