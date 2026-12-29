import { healthSchema } from "@squirrel/schemas";
import { useQuery } from "@tanstack/react-query";

async function loadHealth() {
  const response = await fetch("/api/health");
  if (!response.ok) throw new Error(`The health address answered ${response.status}`);
  return healthSchema.parse(await response.json());
}

export function useHealth() {
  return useQuery({ queryKey: ["health"], queryFn: loadHealth, retry: 1 });
}
