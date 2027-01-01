import { useMe } from "@squirrel/api-client";
import { describeCurrency, listTimeZones, useTranslation } from "@squirrel/i18n";
import { currencySchema } from "@squirrel/schemas";
import { ListGroup, PageHeader, SectionHeader } from "@squirrel/ui";
import { useCanGoBack, useRouter } from "@tanstack/react-router";
import { useId, useMemo, useState } from "react";
import { Page } from "../../shared/page";
import { SignOutButton } from "../../shared/sign-out-button";
import { useErrorText } from "../../shared/use-error-text";
import { MemberList } from "./member-list";
import { readDeviceTimeZone } from "./starting-values";
import { useSetupForm } from "./use-setup-form";

function useChoices(deviceTimeZone: string) {
  const { language } = useTranslation().i18n;
  // Naming about 440 time zones takes some 40 ms, so not on every render.
  return useMemo(
    () => ({
      currencies: currencySchema.options.map((currency) => ({
        value: currency,
        label: describeCurrency(currency, language),
      })),
      timeZones: listTimeZones(language, deviceTimeZone),
    }),
    [language, deviceTimeZone],
  );
}

export function SetupPage() {
  const { t } = useTranslation();
  const formId = useId();
  const deviceTimeZone = readDeviceTimeZone();
  const { currencies, timeZones } = useChoices(deviceTimeZone);
  const { history, navigate } = useRouter();
  const canGoBack = useCanGoBack();
  const { data: me } = useMe();
  // As it was on opening, because saving changes it while this page is still shown.
  const [hasHome] = useState(Boolean(me?.households.length));
  const form = useSetupForm(deviceTimeZone, hasHome);
  // Back to the home this was opened from. The start could choose one that another tab used last.
  const goBack = () => (canGoBack ? history.back() : void navigate({ to: "/" }));
  const title = hasHome ? t("setup.another_home.title") : t("setup.page.title");

  return (
    <Page title={title} width="wide">
      <PageHeader title={title} {...(hasHome && { onBack: goBack })} />
      <form.AppForm>
        <form.Form id={formId} describeFailure={useErrorText()}>
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
            <section className="grid content-start gap-2">
              <SectionHeader title={t("setup.home.title")} />
              <ListGroup kind="fields">
                <form.AppField name="name">
                  {(field) => (
                    <field.TextField label={t("setup.home_name.label")} autoComplete="off" />
                  )}
                </form.AppField>
                <form.AppField name="displayCurrency">
                  {(field) => (
                    <field.Select
                      label={t("setup.currency.label")}
                      placeholder={t("setup.currency.text")}
                      options={currencies}
                    />
                  )}
                </form.AppField>
                <form.AppField name="timeZone">
                  {(field) => (
                    <field.Select label={t("setup.time_zone.label")} options={timeZones} />
                  )}
                </form.AppField>
              </ListGroup>
              <p className="px-1 text-sm text-text-muted">{t("setup.currency.help")}</p>
            </section>
            <section className="grid content-start gap-2">
              <SectionHeader title={t("setup.members.title")} />
              <form.AppField name="displayName">
                {(me) => (
                  <me.Group label={t("setup.members.title")}>
                    <form.AppField name="otherMembers">
                      {(others) => (
                        <MemberList
                          myName={me.state.value}
                          onMyNameChange={me.handleChange}
                          others={others.state.value}
                          onOthersChange={others.handleChange}
                        />
                      )}
                    </form.AppField>
                  </me.Group>
                )}
              </form.AppField>
              <p className="px-1 text-sm text-text-muted">{t("setup.members.help")}</p>
            </section>
          </div>
          <div className="grid lg:ms-auto lg:w-72">
            <form.SaveButton formId={formId}>{t("setup.form.action")}</form.SaveButton>
          </div>
        </form.Form>
      </form.AppForm>
      {!hasHome && (
        <p className="flex flex-wrap items-center justify-center text-text-muted lg:justify-end">
          {t("setup.sign_out.text")}
          <SignOutButton />
        </p>
      )}
    </Page>
  );
}
