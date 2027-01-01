import { useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { ErrorState, Skeleton } from "@squirrel/ui";
import { Outlet } from "@tanstack/react-router";

// No page can be chosen before it is known who is signed in.
export function AppStart() {
  const { t } = useTranslation();
  const { data: me, errorUpdateCount, isFetching, refetch } = useMe();
  if (me !== undefined) return <Outlet />;

  return (
    <main className="mx-auto max-w-lg p-6">
      {/* The count and not the status, which starts again with every new try. */}
      {errorUpdateCount > 0 ? (
        <ErrorState
          text={t("common.app.error")}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : (
        <Skeleton kind="card" />
      )}
    </main>
  );
}
