import { useNavigate } from "@tanstack/react-router";

// Another month or day of the same page. It is in the address, so the back button works.
export function useShowPeriod(householdId: string) {
  const navigate = useNavigate();
  return (search: { month: string } | { day: string }) =>
    void navigate({ to: "/homes/$householdId/expenses", params: { householdId }, search });
}
