import type { Health } from "@squirrel/schemas";

export function getHealth(): Health {
  return { status: "ok" };
}
