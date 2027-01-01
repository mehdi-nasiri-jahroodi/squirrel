import { useTranslation } from "@squirrel/i18n";
import { Banner, SplitLayout } from "@squirrel/ui";
import type { ReactNode } from "react";
import { Page } from "../../shared/page";
import { GoogleButton } from "./google-button";

type SignInLayoutProps = {
  title: string;
  // Registering has more fields, so on a phone it leaves them more room.
  isCompact?: boolean;
  // What went wrong on the way to Google or back.
  problem?: string | undefined;
  // The form and the link to the other page.
  children: ReactNode;
};

// What signing in and registering share. The space above the headline is for the logo.
export function SignInLayout({ title, isCompact = false, problem, children }: SignInLayoutProps) {
  const { t } = useTranslation();

  return (
    <Page title={title} width="full_screen">
      <SplitLayout
        kind="full_screen"
        panel={
          <div
            className={`flex h-full flex-col justify-end gap-2 lg:gap-3 lg:p-6 ${isCompact ? "" : "min-h-48"}`}
          >
            <h1
              className={`font-bold tracking-tight text-balance font-stretch-112% lg:text-5xl ${isCompact ? "text-2xl" : "text-4xl"}`}
            >
              {t("common.panel.title")}
            </h1>
            <p className={isCompact ? "hidden lg:block" : ""}>{t("common.panel.text")}</p>
          </div>
        }
      >
        <div className="grid gap-3">
          <h2
            className={`text-2xl font-bold font-stretch-112% ${isCompact ? "" : "sr-only lg:not-sr-only"}`}
          >
            {title}
          </h2>
          {problem && (
            <div role="alert">
              <Banner icon="error" title={problem} />
            </div>
          )}
          <GoogleButton />
          {!isCompact && (
            <p className="text-center text-sm text-text-muted">{t("sign_in.google.help")}</p>
          )}
          <p className="flex items-center gap-3 text-sm text-text-muted before:h-px before:flex-1 before:bg-track after:h-px after:flex-1 after:bg-track">
            {t("common.or.label")}
          </p>
          {children}
        </div>
      </SplitLayout>
    </Page>
  );
}
