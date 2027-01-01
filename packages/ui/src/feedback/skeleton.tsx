import { useTranslation } from "@squirrel/i18n";

// The shape of what is coming. Only rows have a count.
export type SkeletonProps = { kind?: "row"; count?: number } | { kind: "card"; count?: never };

const LINE = "rounded-full bg-surface-high";

function RowShape() {
  return (
    <div className="joined-corners flex h-16 items-center gap-3.5 bg-surface px-4">
      <div className={`size-6 ${LINE}`} />
      <div className="grid flex-1 gap-2">
        <div className={`h-3 w-1/3 ${LINE}`} />
        <div className={`h-2.5 w-1/2 ${LINE}`} />
      </div>
      <div className={`h-3 w-14 ${LINE}`} />
    </div>
  );
}

function CardShape() {
  return (
    <div className="grid h-44 content-start gap-4 rounded-xl bg-surface p-5">
      <div className={`h-3 w-1/4 ${LINE}`} />
      <div className={`h-10 w-1/2 ${LINE}`} />
    </div>
  );
}

export function Skeleton({ kind = "row", count = 3 }: SkeletonProps) {
  const { t } = useTranslation();

  return (
    <div role="status">
      <span className="sr-only">{t("ui.loading.label")}</span>
      <div aria-hidden className="animate-pulse motion-reduce:animate-none">
        {kind === "card" ? (
          <CardShape />
        ) : (
          <div className="joined-group">
            {Array.from({ length: count }, (_, index) => (
              <RowShape key={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
