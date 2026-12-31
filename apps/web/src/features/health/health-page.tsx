import { useTranslation } from "@squirrel/i18n";
import { useHealth } from "./use-health";

export function HealthPage() {
  const { t } = useTranslation();
  const { status } = useHealth();

  return (
    <main className="grid gap-2 p-6">
      <h1 className="text-3xl font-bold font-stretch-112%">Squirrel</h1>
      <p role="status" className="text-text-muted">
        {t(`health.${status}`)}
      </p>
    </main>
  );
}
