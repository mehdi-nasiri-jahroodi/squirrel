import { useSignIn } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { ListGroup } from "@squirrel/ui";
import { useSelector } from "@tanstack/react-form";
import { useId } from "react";
import { AppLink } from "../../shared/app-link";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { signInFormSchema } from "./form-schemas";
import { SignInLayout } from "./sign-in-layout";
import { useGoogleProblem } from "./use-google-problem";
import { useSignInErrorText } from "../../shared/use-sign-in-error-text";

export function SignInPage() {
  const { t } = useTranslation();
  const formId = useId();
  const { mutateAsync: signIn } = useSignIn();
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: checkOnSave,
    validators: { onDynamic: signInFormSchema },
    onSubmit: async ({ value }) => {
      await signIn(signInFormSchema.parse(value));
    },
  });

  const googleProblem = useGoogleProblem();
  // From the first try with a password on, only its own messages matter.
  const isFormSent = useSelector(form.store, ({ submissionAttempts }) => submissionAttempts > 0);

  return (
    <SignInLayout title={t("sign_in.form.title")} problem={isFormSent ? undefined : googleProblem}>
      <form.AppForm>
        <form.Form id={formId} describeFailure={useSignInErrorText()}>
          <ListGroup kind="fields">
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label={t("common.email.label")}
                  kind="email"
                  autoComplete="username"
                />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.TextField
                  label={t("common.password.label")}
                  kind="password"
                  autoComplete="current-password"
                />
              )}
            </form.AppField>
          </ListGroup>
          <form.SaveButton formId={formId}>{t("sign_in.form.action")}</form.SaveButton>
        </form.Form>
      </form.AppForm>
      <p className="text-center text-text-muted">
        {t("sign_in.register.text")}{" "}
        <AppLink to="/register">{t("sign_in.register.action")}</AppLink>
      </p>
    </SignInLayout>
  );
}
