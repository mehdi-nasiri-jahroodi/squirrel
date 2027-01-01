import { SplitLayout } from "@squirrel/ui";
import type { ReactNode } from "react";
import { Page } from "./page";

type BrandLayoutProps = {
  // For the browser tab and for screen readers.
  pageTitle: string;
  // On the colored panel.
  headline: string;
  text: string;
  // Leaves more room for what is below the panel on a phone.
  isCompact?: boolean;
  children: ReactNode;
};

// The pages before someone is in a home: signing in, registering, and an invite. The space above
// the headline is for the logo.
export function BrandLayout({
  pageTitle,
  headline,
  text,
  isCompact = false,
  children,
}: BrandLayoutProps) {
  return (
    <Page title={pageTitle} width="full_screen">
      <SplitLayout
        kind="full_screen"
        panel={
          <div
            className={`flex h-full flex-col justify-end gap-2 lg:gap-3 lg:p-6 ${isCompact ? "" : "min-h-48"}`}
          >
            <h1
              className={`font-bold tracking-tight text-balance font-stretch-112% wrap-anywhere lg:text-5xl ${isCompact ? "text-2xl" : "text-4xl"}`}
            >
              {headline}
            </h1>
            <p className={`wrap-anywhere ${isCompact ? "hidden lg:block" : ""}`}>{text}</p>
          </div>
        }
      >
        <div className="grid gap-3">{children}</div>
      </SplitLayout>
    </Page>
  );
}
