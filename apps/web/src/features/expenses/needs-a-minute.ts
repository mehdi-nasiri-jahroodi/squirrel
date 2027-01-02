import type { RequestError } from "@squirrel/api-client";

// Trying again at once would only fail again.
export const needsAMinute = ({ code }: RequestError) =>
  code === "too_many_requests" || code === "service_busy";
