import { ErrorState, Skeleton } from "@squirrel/ui";

type LoadStateProps = {
  // What to say when it failed.
  errorText: string;
  load: { errorUpdateCount: number; isFetching: boolean; refetch: () => unknown };
};

// Shown in place of something that is not there yet.
export function LoadState({ errorText, load }: LoadStateProps) {
  // The count and not the status, which starts again with every new try.
  if (load.errorUpdateCount === 0) return <Skeleton kind="card" />;

  return (
    <ErrorState text={errorText} onRetry={() => void load.refetch()} isRetrying={load.isFetching} />
  );
}
