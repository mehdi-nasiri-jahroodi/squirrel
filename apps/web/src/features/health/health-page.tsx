import { useHealth } from "./use-health";

const STATUS_TEXT = {
  pending: "Checking the API…",
  error: "The API does not answer.",
  success: "The API says OK.",
};

export function HealthPage() {
  const { status } = useHealth();

  return (
    <main>
      <h1>Squirrel</h1>
      <p role="status">{STATUS_TEXT[status]}</p>
    </main>
  );
}
