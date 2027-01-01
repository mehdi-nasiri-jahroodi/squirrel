import { useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Outlet } from "@tanstack/react-router";
import { LoadState } from "./load-state";

// No page can be chosen before it is known who is signed in.
export function AppStart() {
  const { t } = useTranslation();
  const me = useMe();
  if (me.data !== undefined) return <Outlet />;

  return (
    <main className="mx-auto max-w-lg p-6">
      <LoadState errorText={t("common.app.error")} load={me} />
    </main>
  );
}
