import type { Period } from "@squirrel/schemas";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { householdQuery } from "./household";
import { loadAnswer } from "./request-error";

const { expenses } = api.households[":householdId"];

// Never fresh for long: someone else in the home can add an expense at any time.
export const expensesQuery = (householdId: string, { start, end }: Period) =>
  queryOptions({
    queryKey: [...householdQuery(householdId).queryKey, "expenses", start, end],
    queryFn: async () => {
      const answer = await loadAnswer(
        expenses.$get({ param: { householdId }, query: { start, end } }),
      );
      return answer.expenses;
    },
  });

// The expenses of a period, the newest day first.
export const useExpenses = (householdId: string, period: Period) =>
  useQuery(expensesQuery(householdId, period));
