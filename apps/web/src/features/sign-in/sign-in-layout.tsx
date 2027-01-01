import { useTranslation } from "@squirrel/i18n";
import { Banner } from "@squirrel/ui";
import type { ReactNode } from "react";
import { BrandLayout } from "../../shared/brand-layout";
import { GoogleButton } from "../../shared/google-button";
import { OrLine } from "../../shared/or-line";

type SignInLayoutProps = {
  title: string;
  // Registering has more fields, so on a phone it leaves them more room.
  isCompact?: boolean;
  // What went wrong on the way to Google or back.
  problem?: string | undefined;
  // The form and the link to the other page.
  children: ReactNode;
};

// What signing in and registering share.
export function SignInLayout({ title, isCompact = false, problem, children }: SignInLayoutProps) {
  const { t } = useTranslation();

  return (
    <BrandLayout
      pageTitle={title}
      headline={t("common.panel.title")}
      text={t("common.panel.text")}
      isCompact={isCompact}
    >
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
      <OrLine />
      {children}
    </BrandLayout>
  );
}
