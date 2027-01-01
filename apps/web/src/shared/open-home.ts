import { type Me, useMe } from "@squirrel/api-client";
import { useParams } from "@tanstack/react-router";
import { useEffect } from "react";

// Only an ID, and only on this device.
const LAST_HOME_KEY = "last-home";

// The home that the address names. Undefined when the person is not in it.
export function useOpenHome() {
  const { householdId } = useParams({ strict: false });
  return useMe().data?.households.find(({ id }) => id === householdId);
}

export function useRememberHome(householdId: string | undefined) {
  useEffect(() => {
    if (householdId) localStorage.setItem(LAST_HOME_KEY, householdId);
  }, [householdId]);
}

// The home used last, or the first one.
export function chooseHome({ households }: Me) {
  const lastId = localStorage.getItem(LAST_HOME_KEY);
  return households.find(({ id }) => id === lastId) ?? households[0];
}
